#!/usr/bin/env sh
# Behavior test for run-in-image.sh, with a stub docker first on PATH that records
# each call's arguments: the repository mount, the working directory, the host's user,
# the per-image cache volume and its one-time chown, -e passthrough, arguments kept
# word for word, the command's exit status passed through, the refusal of an image with
# no tag, a `latest` tag, or a registry port mistaken for a tag, a digest accepted, a
# missing or escaping project directory refused, and a missing docker named.
#   run-in-image.test.sh
# RUN_IN_IMAGE_SCRIPT runs another copy of the script. Needs no Docker.
set -eu
cd "$(dirname "$0")/.."

script="${RUN_IN_IMAGE_SCRIPT:-scripts/run-in-image.sh}"
root="$(pwd)"
uid="$(id -u)"
gid="$(id -g)"

scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT

failures=0
fail() {
  echo "run-in-image.test.sh: FAIL: $*" >&2
  failures=$((failures + 1))
}

# The stub appends each call to calls, one argument per line, a call ending in a
# line `--end--`. `volume inspect` succeeds only when STUB_VOLUME_EXISTS=1; the
# main `run` (the one not the chown) exits STUB_EXIT.
mkdir -p "$scratch/bin"
cat >"$scratch/bin/docker" <<'EOF'
#!/usr/bin/env sh
for a in "$@"; do printf '%s\n' "$a"; done >>"$STUB_CALLS"
echo --end-- >>"$STUB_CALLS"
if [ "$1 $2" = "volume inspect" ]; then
  [ "${STUB_VOLUME_EXISTS:-0}" = 1 ]
  exit
fi
case " $* " in
  *" --entrypoint chown "*) exit 0 ;;
esac
[ "$1" = run ] && exit "${STUB_EXIT:-0}"
exit 0
EOF
chmod +x "$scratch/bin/docker"

# run <arg>... runs the script with the stub, keeping stderr in err, the calls in
# calls, and the exit status in status.
run() {
  : >"$scratch/calls"
  _r_status=0
  PATH="$scratch/bin:$PATH" STUB_CALLS="$scratch/calls" sh "$script" "$@" \
    >"$scratch/out" 2>"$scratch/err" </dev/null || _r_status=$?
  echo "$_r_status" >"$scratch/status"
}

# last_call prints the last recorded call, one argument per line.
last_call() {
  awk 'BEGIN { RS = "--end--\n" } { last = $0 } END { printf "%s", last }' "$scratch/calls"
}

# has_seq <name> <arg>... fails unless the last call holds the arguments in a row.
has_seq() {
  _h_name="$1"
  shift
  last_call >"$scratch/last"
  printf '%s\n' "$@" >"$scratch/seq"
  if ! awk -v n="$#" '
    NR == FNR { want[FNR] = $0; next }
    { got[++g] = $0 }
    END {
      for (i = 1; i + n - 1 <= g; i++) {
        ok = 1
        for (j = 1; j <= n; j++) if (got[i + j - 1] != want[j]) { ok = 0; break }
        if (ok) exit 0
      }
      exit 1
    }' "$scratch/seq" "$scratch/last"; then
    fail "$_h_name: last docker call lacks: $*; got:"
    sed 's/^/  /' "$scratch/last" >&2
  fi
}

expect_status() {
  if [ "$(cat "$scratch/status")" != "$2" ]; then
    fail "$1: want exit $2, got $(cat "$scratch/status"); stderr:"
    sed 's/^/  /' "$scratch/err" >&2
  fi
}

# expect_refused <name> <want-in-stderr> <arg>... fails unless the script exits 2,
# names the text, and calls docker never.
expect_refused() {
  _e_name="$1"
  _e_want="$2"
  shift 2
  run "$@"
  expect_status "$_e_name" 2
  grep -qF -- "$_e_want" "$scratch/err" || fail "$_e_name: stderr lacks '$_e_want': $(cat "$scratch/err")"
  [ ! -s "$scratch/calls" ] || fail "$_e_name: docker was called"
}

# A pinned image and a project: the main call's mount, working directory, user,
# cache volume, environment, image, and command, and no -t without a terminal.
STUB_VOLUME_EXISTS=1 run node:24-alpine clients/typescript node --version
expect_status pinned 0
has_seq pinned run --rm -i --user "$uid:$gid"
has_seq pinned -v "$root:/work" -w /work/clients/typescript
has_seq pinned -v authstar-cache-node-24-alpine:/cache -e HOME=/cache -e XDG_CACHE_HOME=/cache/.cache
has_seq pinned node:24-alpine node --version
last_call | grep -qx -- -t && fail "pinned: -t passed with stdin not a terminal"
grep -qx create "$scratch/calls" && fail "pinned: volume created though it exists"

# A new volume is created and handed to the host's user once, as root, with chown.
run node:24-alpine clients/typescript true
expect_status new-volume 0
grep -qx create "$scratch/calls" || fail "new-volume: volume not created"
awk 'BEGIN { RS = "--end--\n" } /--entrypoint\nchown/ { found = 1; print > "/dev/stderr" } END { exit !found }' \
  "$scratch/calls" 2>"$scratch/chown" || fail "new-volume: no chown run"
grep -qx -- "0:0" "$scratch/chown" || fail "new-volume: chown not run as root"
grep -qx -- "$uid:$gid" "$scratch/chown" || fail "new-volume: chown not to $uid:$gid"
grep -qx -- "authstar-cache-node-24-alpine:/cache" "$scratch/chown" || fail "new-volume: chown not on the cache volume"

# Each -e reaches the container; arguments with spaces and quotes arrive word for word.
STUB_VOLUME_EXISTS=1 run -e CARGO_HOME=/cache/cargo -e 'MSG=a b' rust:1.90-slim clients/rust sh -c "echo 'it''s' \"a b\""
expect_status env 0
has_seq env -e CARGO_HOME=/cache/cargo -e 'MSG=a b'
has_seq env rust:1.90-slim sh -c "echo 'it''s' \"a b\""
has_seq env -w /work/clients/rust -v authstar-cache-rust-1.90-slim:/cache

# The command's exit status is the script's.
STUB_VOLUME_EXISTS=1 STUB_EXIT=3 run node:24-alpine clients/typescript false
expect_status exit-code 3

# A digest pins the image; its volume name holds only safe characters.
digest="sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"
STUB_VOLUME_EXISTS=1 run "docker.io/library/node@$digest" . true
expect_status digest 0
has_seq digest -w /work -v "authstar-cache-docker.io-library-node-sha256-${digest#sha256:}:/cache"

expect_refused untagged "has no tag or digest" node clients/typescript true
expect_refused latest "tagged latest" node:latest clients/typescript true
expect_refused registry-port "has no tag or digest" localhost:5000/node clients/typescript true
expect_refused empty-tag "has no tag or digest" node: clients/typescript true
expect_refused missing-project "does not exist" node:24-alpine clients/no-such-project true
expect_refused absolute-project "relative to the repository root" node:24-alpine /tmp true
expect_refused escaping-project "inside the repository" node:24-alpine ../elsewhere true
expect_refused no-command "usage:" node:24-alpine clients/typescript
expect_refused bad-env "NAME=VALUE" -e novalue node:24-alpine clients/typescript true

# A missing docker fails with 127, naming it: PATH holds only the tools the script
# needs besides docker.
mkdir -p "$scratch/nodocker"
for tool in dirname id sed tr; do
  ln -s "$(command -v "$tool")" "$scratch/nodocker/$tool"
done
shell="$(command -v sh)"
_status=0
PATH="$scratch/nodocker" "$shell" "$script" node:24-alpine clients/typescript true \
  >"$scratch/out" 2>"$scratch/err" </dev/null || _status=$?
[ "$_status" = 127 ] || fail "missing-docker: want exit 127, got $_status: $(cat "$scratch/err")"
grep -qF "docker is not on PATH" "$scratch/err" || fail "missing-docker: stderr does not name docker: $(cat "$scratch/err")"

if [ "$failures" -gt 0 ]; then
  echo "run-in-image.test.sh: $failures failure(s)" >&2
  exit 1
fi
echo "run-in-image.test.sh: ok"
