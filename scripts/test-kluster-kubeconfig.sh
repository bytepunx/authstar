#!/usr/bin/env sh
# Tests that kluster_require (scripts/lib-kluster.sh) follows a moved k3d API
# port (I-0023): when the kept kubeconfig names a port nothing listens on, it
# reads the port k3d's server load balancer publishes now and goes on with a
# kubeconfig copy under FLAI_KLUSTER_STATE, never writing the kept file, and
# warns that flai's own later steps still read the kept file (I-0074).
# It needs no cluster: a fake kubectl and a fake docker stand in on PATH.
#
# Usage, from the checkout's root: sh scripts/test-kluster-kubeconfig.sh
#   KLUSTER_LIB=<file>  the library to test; default scripts/lib-kluster.sh
set -eu
cd "$(dirname "$0")/.."

KLUSTER_LIB="${KLUSTER_LIB:-scripts/lib-kluster.sh}"
[ -f "$KLUSTER_LIB" ] || { echo "test-kluster-kubeconfig.sh: $KLUSTER_LIB not found" >&2; exit 2; }

scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT

dead_port=41600
live_port=40820

# The fakes, first on PATH.
mkdir -p "$scratch/bin"

cat > "$scratch/bin/kubectl" <<'EOF'
#!/usr/bin/env sh
# Fake kubectl: config view (jsonpath for a context's cluster or a cluster's
# server), config set-cluster --server, and get --raw /readyz, which answers
# only when $KUBECONFIG names FAKE_LIVE_PORT.
set -eu
kubeconfig="${KUBECONFIG:-}"
jsonpath=""
server=""
words=""
while [ "$#" -gt 0 ]; do
  case "$1" in
    --kubeconfig) kubeconfig="$2"; shift 2 ;;
    --context) shift 2 ;;
    --server) server="$2"; shift 2 ;;
    -o) jsonpath="$2"; shift 2 ;;
    *) words="$words $1"; shift ;;
  esac
done
case "$words" in
  " config view")
    case "$jsonpath" in
      *'.contexts['*) sed -n 's/^    cluster: //p' "$kubeconfig" ;;
      *'.clusters['*) sed -n 's/^    server: //p' "$kubeconfig" ;;
      *) echo "fake kubectl: unexpected jsonpath $jsonpath" >&2; exit 2 ;;
    esac
    ;;
  " config set-cluster "*)
    sed "s#^    server: .*#    server: $server#" "$kubeconfig" > "$kubeconfig.new"
    cat "$kubeconfig.new" > "$kubeconfig"
    rm -f "$kubeconfig.new"
    ;;
  " get --raw /readyz")
    port="$(sed -n 's/^    server: .*:\([0-9]*\)$/\1/p' "$kubeconfig")"
    if [ "$port" = "$FAKE_LIVE_PORT" ]; then
      echo ok
    else
      echo "Get \"https://0.0.0.0:$port/readyz\": dial tcp 0.0.0.0:$port: connect: connection refused" >&2
      exit 1
    fi
    ;;
  *) echo "fake kubectl: unexpected command:$words" >&2; exit 2 ;;
esac
EOF

cat > "$scratch/bin/docker" <<'EOF'
#!/usr/bin/env sh
# Fake docker: port <name> 6443 prints FAKE_LIVE_PORT for k3d-test-serverlb,
# unless FAKE_NO_LB=1, when the container does not exist.
set -eu
if [ "$1" = port ] && [ "$2" = k3d-test-serverlb ] && [ "$3" = 6443 ] && [ "${FAKE_NO_LB:-}" != 1 ]; then
  printf '0.0.0.0:%s\n[::]:%s\n' "$FAKE_LIVE_PORT" "$FAKE_LIVE_PORT"
  exit 0
fi
echo "Error response from daemon: No such container: $2" >&2
exit 1
EOF

chmod +x "$scratch/bin/kubectl" "$scratch/bin/docker"
PATH="$scratch/bin:$PATH"
export PATH

FLAI_KLUSTER_NAMESPACE=s-9999
FLAI_KLUSTER_PREFIX=s9999_
FLAI_KLUSTER_TAG="test"
FLAI_KLUSTER_STATE="$scratch/state/s-9999"
FLAI_KLUSTER_CONTEXT=k3d-test
FAKE_LIVE_PORT="$live_port"
export FLAI_KLUSTER_NAMESPACE FLAI_KLUSTER_PREFIX FLAI_KLUSTER_TAG FLAI_KLUSTER_STATE FLAI_KLUSTER_CONTEXT FAKE_LIVE_PORT
unset KLUSTER_DRY_RUN FAKE_NO_LB

kept="$scratch/kept/kubeconfig"
copy="$FLAI_KLUSTER_STATE/kubeconfig"

# reset writes the kept kubeconfig naming port $1, and a reference copy of it,
# and removes the state folder.
reset() {
  rm -rf "$scratch/kept" "$scratch/state"
  mkdir -p "$scratch/kept"
  cat > "$kept" <<EOF
apiVersion: v1
clusters:
- cluster:
    server: https://0.0.0.0:$1
  name: k3d-test
contexts:
- context:
    cluster: k3d-test
    user: admin@k3d-test
  name: k3d-test
current-context: k3d-test
kind: Config
EOF
  cp "$kept" "$scratch/kept.orig"
}

# run_require sources the library and runs kluster_require in a subshell with
# KUBECONFIG at the kept file, keeping its exit code in rc, the KUBECONFIG it
# leaves in $scratch/out, and its stderr in $scratch/err.
run_require() {
  rm -f "$scratch/out" "$scratch/err"
  if (
    KUBECONFIG="$kept"
    export KUBECONFIG
    # shellcheck source=scripts/lib-kluster.sh
    . "$KLUSTER_LIB"
    kluster_require
    printf '%s\n' "$KUBECONFIG" > "$scratch/out"
  ) 2>"$scratch/err"; then
    rc=0
  else
    rc=$?
  fi
}

failed=0
why=""
# expect adds $1 to why, the reasons the case failed, unless the rest of its
# arguments, run as a command, succeed.
expect() {
  _what="$1"
  shift
  "$@" || why="${why:+$why; }$_what"
}

# report prints ok or FAIL for the case $1, with why and kluster_require's stderr.
report() {
  if [ -z "$why" ]; then
    echo "ok   $1"
  else
    echo "FAIL $1: $why"
    sed 's/^/     stderr: /' "$scratch/err" 2>/dev/null || true
    failed=1
  fi
  why=""
}

# out_is and mode_600 are run through expect, which shellcheck cannot follow.
# shellcheck disable=SC2317
# out_is is true when kluster_require left KUBECONFIG at $1.
out_is() {
  [ "$(cat "$scratch/out" 2>/dev/null)" = "$1" ]
}

# mode_600 is true when $1 is readable and writable by its owner alone.
# shellcheck disable=SC2317 # run through expect
mode_600() {
  [ -n "$(find "$1" -prune -perm 600 2>/dev/null)" ]
}

# no_kept_warning is true when kluster_require warned nothing of the kept kubeconfig.
# shellcheck disable=SC2317 # run through expect
no_kept_warning() {
  ! grep -q "warning: the kept kubeconfig" "$scratch/err"
}

# 1. I-0023: the kept kubeconfig names the dead port; the load balancer publishes another.
reset "$dead_port"
run_require
expect "exit $rc, not 0" [ "$rc" = 0 ]
expect "KUBECONFIG is not the copy $copy" out_is "$copy"
expect "the copy does not name port $live_port" grep -qs "^    server: https://0.0.0.0:$live_port\$" "$copy"
expect "the copy is not mode 600" mode_600 "$copy"
expect "the kept kubeconfig changed" cmp -s "$kept" "$scratch/kept.orig"
report "moved API port: kluster_require follows the port k3d publishes, in a copy"

# 1b. I-0074: the same heal warns that flai's own later steps read the stale kept file.
expect "stderr does not warn of the kept kubeconfig $kept" grep -qF "warning: the kept kubeconfig $kept still names https://0.0.0.0:$dead_port" "$scratch/err"
expect "the warning does not name flai-agent" grep -q "warning: .*ServiceAccount flai-agent" "$scratch/err"
expect "the warning does not name I-0074" grep -q "warning: .*(I-0074)" "$scratch/err"
expect "the warning does not name flai kluster up" grep -q "warning: .*flai kluster up writes it again" "$scratch/err"
report "moved API port: kluster_require warns that flai's own steps still read the kept kubeconfig"

# 2. The port moved, but no load balancer is found.
reset "$dead_port"
FAKE_NO_LB=1
export FAKE_NO_LB
run_require
unset FAKE_NO_LB
expect "exit 0" [ "$rc" != 0 ]
expect "stderr does not name flai kluster up" grep -q "flai kluster up" "$scratch/err"
expect "the kept kubeconfig changed" cmp -s "$kept" "$scratch/kept.orig"
expect "a copy was written" [ ! -e "$copy" ]
report "no load balancer: kluster_require fails naming flai kluster up"

# 3. The kept kubeconfig's port is live.
reset "$live_port"
run_require
expect "exit $rc, not 0" [ "$rc" = 0 ]
expect "KUBECONFIG is not the kept file" out_is "$kept"
expect "a copy was written" [ ! -e "$copy" ]
expect "the kept kubeconfig changed" cmp -s "$kept" "$scratch/kept.orig"
expect "stderr warns of the kept kubeconfig" no_kept_warning
report "live port: kluster_require keeps KUBECONFIG, writes no copy, and warns of nothing"

exit "$failed"
