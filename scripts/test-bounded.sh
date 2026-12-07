#!/usr/bin/env sh
# Runs a test command with a time limit, so a test that never ends fails instead of holding
# its caller (flai test, make test, CI) until that caller's own timeout (I-0058).
# Usage: scripts/test-bounded.sh <seconds> <command> [arg...]
#   Runs the command. When it has not ended after <seconds>, stops it and every process it
#   started, prints one line naming the command and the limit to stderr, and exits 124, as
#   timeout(1) does. Otherwise exits with the command's own status.
#   When the command is `node --test ...` and gives no --test-timeout, the bound passes
#   --test-timeout of three quarters of the limit, so a test that awaits forever fails with
#   its own name before the outer bound stops the run; a file whose open handle keeps node
#   alive is stopped by the outer bound, and node --test names it as interrupted.
#   Uses coreutils timeout(1), which signals the command's whole process group, so the
#   per-file children node --test starts die with it and no one holds the caller's pipe.
#   Where timeout(1) is missing, or TEST_BOUNDED_FALLBACK=1, it watches the command itself
#   and stops it and its descendants, found through ps.
set -eu

usage() {
  echo "usage: scripts/test-bounded.sh <seconds> <command> [arg...]" >&2
  exit 2
}

[ "$#" -ge 2 ] || usage
limit=$1
shift
case "$limit" in
  '' | *[!0-9]*) echo "test-bounded.sh: the limit \"$limit\" is not a whole number of seconds" >&2; usage ;;
esac
[ "$limit" -gt 0 ] || { echo "test-bounded.sh: the limit must be above 0 seconds" >&2; usage; }

# Give node --test a per-test timeout under the outer limit, unless the caller set one.
if [ "$1" = node ]; then
  has_test=0
  has_timeout=0
  for a in "$@"; do
    case "$a" in
      --test) has_test=1 ;;
      --test-timeout | --test-timeout=*) has_timeout=1 ;;
    esac
  done
  if [ "$has_test" = 1 ] && [ "$has_timeout" = 0 ]; then
    test_timeout=$((limit * 750))
    [ "$test_timeout" -ge 1000 ] || test_timeout=1000
    shift
    set -- node "--test-timeout=$test_timeout" "$@"
  fi
fi

# Seconds between asking the command to stop and killing what is left of it.
grace=5

report_timeout() {
  echo "test-bounded.sh: $* did not end within ${limit}s; stopped it" >&2
  exit 124
}

if [ "${TEST_BOUNDED_FALLBACK:-0}" != 1 ] && command -v timeout >/dev/null 2>&1; then
  start=$(date +%s)
  status=0
  timeout -k "$grace" "$limit" "$@" || status=$?
  # timeout(1) answers 124 when it stopped the command, 137 when it had to kill it.
  if { [ "$status" -eq 124 ] || [ "$status" -eq 137 ]; } && [ $(($(date +%s) - start)) -ge "$limit" ]; then
    report_timeout "$@"
  fi
  exit "$status"
fi

# Fallback: the command's descendants, children first, by walking ps's parent links.
descendants() {
  for child in $(ps -A -o pid= -o ppid= | awk -v p="$1" '$2 == p { print $1 }'); do
    descendants "$child"
    echo "$child"
  done
}

# Signals the command and every process under it, deepest first.
signal_tree() {
  sig=$1
  pids="$(descendants "$2") $2"
  for p in $pids; do
    kill "-$sig" "$p" 2>/dev/null || true
  done
}

"$@" &
pid=$!
watcher=
stop_watcher() {
  if [ -n "$watcher" ]; then
    signal_tree TERM "$watcher"
    wait "$watcher" 2>/dev/null || true
    watcher=
  fi
}
# Called from the traps below, which shellcheck does not follow.
# shellcheck disable=SC2317
on_signal() {
  stop_watcher
  signal_tree TERM "$pid"
  exit "$1"
}
trap 'on_signal 130' INT
trap 'on_signal 143' TERM

marker=$(mktemp)
trap 'rm -f "$marker"' EXIT
(
  sleep "$limit"
  echo timed-out >"$marker"
  signal_tree TERM "$pid"
  i=0
  while [ "$i" -lt "$grace" ] && kill -0 "$pid" 2>/dev/null; do
    sleep 1
    i=$((i + 1))
  done
  signal_tree KILL "$pid"
) &
watcher=$!

status=0
wait "$pid" || status=$?
if [ -s "$marker" ]; then
  wait "$watcher" 2>/dev/null || true
  report_timeout "$@"
fi
stop_watcher
exit "$status"
