#!/usr/bin/env sh
# Tests scripts/test-bounded.sh against the hang I-0058 describes: a node:test file that leaves
# a server listening keeps node --test alive, and one that awaits a promise that never settles
# holds its test forever. Under the bound each must fail within the limit, named, and leave no
# process behind; a passing file must still pass. Every case runs both through timeout(1) and
# through the bound's ps fallback (TEST_BOUNDED_FALLBACK=1).
# Usage: scripts/test-bounded.test.sh
#   TEST_BOUNDED_SCRIPT runs the cases against another copy of the bound, such as one that
#   runs the command with no bound, to show the hang the test reproduces.
set -eu
cd "$(dirname "$0")/.."
bound=${TEST_BOUNDED_SCRIPT:-scripts/test-bounded.sh}
limit=4
# Time allowed past the limit: node's start and report, and the bound's grace before KILL.
margin=8

tmp=$(mktemp -d)
# The processes still running a fixture: their command line names the temporary folder.
leftovers() {
  ps -A -o pid= -o args= | awk -v d="$tmp/" 'index($0, d) && !/awk/'
}
cleanup() {
  for p in $(leftovers | awk '{ print $1 }'); do
    kill -KILL "$p" 2>/dev/null || true
  done
  rm -rf "$tmp"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

cat >"$tmp/open-server.test.mjs" <<'EOF'
import { test } from 'node:test';
import net from 'node:net';

test('leaves a server listening', async () => {
  const server = net.createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
});
EOF
cat >"$tmp/never-settles.test.mjs" <<'EOF'
import { test } from 'node:test';

test('awaits a promise that never settles', async () => {
  await new Promise(() => {});
});
EOF
cat >"$tmp/passes.test.mjs" <<'EOF'
import { test } from 'node:test';
import assert from 'node:assert/strict';

test('adds', () => {
  assert.equal(1 + 1, 2);
});
EOF

failures=0
fail() {
  echo "FAIL: $*" >&2
  failures=$((failures + 1))
}

# Runs one fixture under the bound: $1 the mode, $2 the fixture's name, $3 pass or fail, then
# the strings its output must hold. Its output goes through a pipe, as flai test reads it, so
# a child left holding the pipe keeps the case from ending.
run_case() {
  mode=$1
  fixture=$2
  expect=$3
  shift 3
  name="$mode $fixture"
  start=$(date +%s)
  out=$({
    st=0
    sh "$bound" "$limit" node --test "$tmp/$fixture.test.mjs" </dev/null 2>&1 || st=$?
    echo "$st" >"$tmp/status"
  } | cat)
  elapsed=$(($(date +%s) - start))
  status=$(cat "$tmp/status")
  failed_before=$failures
  if [ "$elapsed" -gt $((limit + margin)) ]; then
    fail "$name: took ${elapsed}s, more than the ${limit}s limit plus ${margin}s"
  fi
  left=$(leftovers)
  [ -z "$left" ] || fail "$name: left processes behind: $left"
  if [ "$expect" = pass ]; then
    [ "$status" = 0 ] || fail "$name: exited $status, not 0"
  else
    [ "$status" != 0 ] || fail "$name: exited 0, not non-zero"
  fi
  for want in "$@"; do
    case "$out" in
      *"$want"*) ;;
      *) fail "$name: output does not name \"$want\"" ;;
    esac
  done
  if [ "$failures" -eq "$failed_before" ]; then
    echo "ok: $name exited $status in ${elapsed}s" >&2
  else
    printf '%s\n' "$out" | sed 's/^/  | /' >&2
  fi
}

for mode in timeout fallback; do
  if [ "$mode" = fallback ]; then TEST_BOUNDED_FALLBACK=1; else TEST_BOUNDED_FALLBACK=0; fi
  export TEST_BOUNDED_FALLBACK
  run_case "$mode" open-server fail open-server.test.mjs "within ${limit}s"
  run_case "$mode" never-settles fail never-settles.test.mjs "awaits a promise that never settles" "timed out"
  run_case "$mode" passes pass
done

if [ "$failures" -gt 0 ]; then
  echo "test-bounded.test.sh: $failures failure(s)" >&2
  exit 1
fi
echo "test-bounded.test.sh: all cases passed" >&2
