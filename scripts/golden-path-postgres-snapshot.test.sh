#!/usr/bin/env bash
# Tests the golden path's failure diagnosis of the shared Postgres without a
# cluster (I-0093): puts a fake kubectl and a fake timeout first on PATH,
# sources integration/scripts/lib.sh, and runs diagnose_failure in three
# cases, each in a subshell:
#   a. psql gets no answer within the snapshot's 30 s bound: the run must still
#      print the Postgres pod's state, its requests and limits, and its last log
#      lines, read without psql, and then say Postgres gave no answer;
#   b. every read is refused, as when the caller may not read the postgres
#      namespace: each read prints one "could not" line, and diagnose_failure
#      still returns 0;
#   c. psql answers: the snapshot is printed, and its queries include the
#      connections in use against max_connections.
#   golden-path-postgres-snapshot.test.sh
# GOLDEN_PATH_LIB sources another copy of lib.sh, such as main's, to show the
# test fails without the change. Needs only bash, grep, and sed.
set -euo pipefail
cd "$(dirname "$0")/.."

lib="${GOLDEN_PATH_LIB:-integration/scripts/lib.sh}"
[[ -f "$lib" ]] || { echo "golden-path-postgres-snapshot.test.sh: $lib not found; run from the checkout or set GOLDEN_PATH_LIB" >&2; exit 2; }
lib="$(cd "$(dirname "$lib")" && pwd)/$(basename "$lib")"

scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT

failures=0
fail() {
  echo "golden-path-postgres-snapshot.test.sh: FAIL: $*" >&2
  failures=$((failures + 1))
}

# The fake kubectl records its arguments, one call a line, and answers by
# FAKE_KUBECTL_MODE:
#   ok      get pod prints the pod's fields, logs prints Postgres log lines,
#           exec prints a psql snapshot;
#   refuse  every call prints the API server's Forbidden error and exits 1.
# A get pod by label (service_log_tail's) finds no pod in either mode.
mkdir -p "$scratch/bin"
cat >"$scratch/bin/kubectl" <<'EOF'
#!/usr/bin/env bash
echo "$*" >>"$FAKE_KUBECTL_ARGS"
if [[ "$FAKE_KUBECTL_MODE" = refuse ]]; then
  echo 'Error from server (Forbidden): pods "postgresql-0" is forbidden: User "system:serviceaccount:s-0113:agent" cannot get resource "pods" in the namespace "postgres"' >&2
  exit 1
fi
case " $* " in
  *" -l "*) exit 0 ;;
  *" get pod "*)
    printf '%s\n' 'pod: phase=Running started=2026-12-09T01:00:00Z conditions=Ready=True ' \
      'container postgresql: ready=true restarts=3 state={"running":{}} last-terminated=OOMKilled/137@2026-12-09T01:24:10Z' \
      'container postgresql: requests={"cpu":"250m","memory":"256Mi"} limits={"memory":"512Mi"}'
    ;;
  *" logs "*)
    echo '2026-12-09 01:24:20 UTC LOG:  database system was interrupted; last known up at 2026-12-09 01:20:00 UTC'
    echo '2026-12-09 01:24:30 UTC LOG:  database system is ready to accept connections'
    ;;
  *" exec "*)
    printf '%s\n' '-- max_connections' ' max_connections ' '-----------------' ' 100' \
      '-- client connections in use, of max_connections' ' client_connections | max_connections ' ' 97 | 100'
    ;;
esac
EOF
# The fake timeout drops its duration and runs the command, but answers 124,
# as timeout does when its bound ends, for an exec while FAKE_EXEC_STALL is 1.
cat >"$scratch/bin/timeout" <<'EOF'
#!/usr/bin/env bash
shift
if [[ "${FAKE_EXEC_STALL:-0}" = 1 && " $* " = *" exec "* ]]; then
  echo "$*" >>"$FAKE_KUBECTL_ARGS"
  exit 124
fi
exec "$@"
EOF
chmod +x "$scratch/bin/kubectl" "$scratch/bin/timeout"

# run_case <name> <mode> <stall> runs diagnose_failure for tower in s-0113 with
# the fakes, writing its stderr to $scratch/<name>.out and its arguments to
# $scratch/<name>.args, and prints its exit status.
run_case() {
  local name="$1" mode="$2" stall="$3" rc=0
  : >"$scratch/$name.args"
  (
    export PATH="$scratch/bin:$PATH" FAKE_KUBECTL_MODE="$mode" FAKE_EXEC_STALL="$stall" \
      FAKE_KUBECTL_ARGS="$scratch/$name.args" KLUSTER_KUBE_CONTEXT=k3d-test
    # shellcheck source=/dev/null
    source "$lib"
    diagnose_failure s-0113 tower
  ) 2>"$scratch/$name.out" || rc=$?
  echo "$rc"
}

expect() {
  local name="$1" pattern="$2"
  grep -qF -- "$pattern" "$scratch/$name.out" || fail "case $name: expected output to hold: $pattern"
}

# a. psql stalls: the pod's state and log are printed before the stall.
rc="$(run_case stall ok 1)"
[[ "$rc" = 0 ]] || fail "case stall: diagnose_failure exited $rc, want 0"
expect stall 'diagnose: Postgres pod postgres/postgresql-0:'
expect stall 'restarts=3'
expect stall 'last-terminated=OOMKilled/137@2026-12-09T01:24:10Z'
expect stall 'limits={"memory":"512Mi"}'
expect stall 'diagnose: Postgres pod postgres/postgresql-0, last 50 log lines:'
expect stall 'database system was interrupted'
expect stall 'no answer within 30s'
grep -q -- '--context k3d-test get pod -n postgres postgresql-0' "$scratch/stall.args" \
  || fail "case stall: the pod read did not name the context and postgres/postgresql-0"
grep -q -- '--context k3d-test logs -n postgres postgresql-0 --all-containers=true --tail=50' "$scratch/stall.args" \
  || fail "case stall: the log read did not ask for postgresql-0's last 50 lines"
state_line="$(grep -n 'diagnose: Postgres pod postgres/postgresql-0:' "$scratch/stall.out" | cut -d: -f1 | head -1)"
stall_line="$(grep -n 'no answer within 30s' "$scratch/stall.out" | cut -d: -f1 | head -1)"
[[ -n "$state_line" && -n "$stall_line" && "$state_line" -lt "$stall_line" ]] \
  || fail "case stall: the pod's state must come before the snapshot"

# b. every read refused: one "could not" line each, and still exit 0.
rc="$(run_case refuse refuse 0)"
[[ "$rc" = 0 ]] || fail "case refuse: diagnose_failure exited $rc, want 0"
expect refuse 'diagnose: could not read the Postgres pod postgres/postgresql-0: Error from server (Forbidden)'
expect refuse "diagnose: could not read the Postgres pod postgres/postgresql-0's log: Error from server (Forbidden)"
expect refuse 'diagnose: could not take a Postgres snapshot'

# c. psql answers: the snapshot is printed, with connections against max.
rc="$(run_case answer ok 0)"
[[ "$rc" = 0 ]] || fail "case answer: diagnose_failure exited $rc, want 0"
expect answer 'diagnose: Postgres pod postgres/postgresql-0:'
expect answer 'diagnose: Postgres snapshot (postgres/statefulset/postgresql):'
expect answer '97 | 100'
grep -q -- "current_setting('max_connections')" "$scratch/answer.args" \
  || fail "case answer: the snapshot did not query connections in use against max_connections"
if grep -qi 'PGPASSWORD=postgres' "$scratch/answer.out"; then
  fail "case answer: the output printed the password"
fi

if (( failures > 0 )); then
  for name in stall refuse answer; do
    echo "--- $name output:" >&2
    cat "$scratch/$name.out" >&2
  done
  exit 1
fi
echo "golden-path-postgres-snapshot.test.sh: ok"
