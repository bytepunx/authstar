#!/usr/bin/env sh
# Behavior test for scripts/kluster-build.sh's retry (I-0026, I-0053, I-0097), against a fake
# `docker` first on PATH, so it needs neither Docker nor a registry.
#   test-kluster-build.sh [script]
# The script under test defaults to scripts/kluster-build.sh beside this one; give
# another path to run the cases against an older copy. Prints one line per case
# and exits non-zero on the first that fails.
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
script="${1:-$here/kluster-build.sh}"
[ -f "$script" ] || { echo "test-kluster-build.sh: no script at $script" >&2; exit 2; }

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir "$work/bin"

# The fake counts its calls in $FAKE_CALLS and answers `build` by $FAKE_MODE:
#   flaky   fails the first call with I-0026's line, then passes
#   always  fails every call with I-0026's line
#   dns     fails the first call with I-0053's DNS lookup line, then passes
#   memory  fails the first call with I-0097's "cannot allocate memory" line, then passes
#   compile fails with a compile error and exit 7
#   ok      passes at once
# It writes its last call's arguments, one a line, to $FAKE_ARGS.
cat > "$work/bin/docker" <<'EOF'
#!/usr/bin/env sh
set -eu
n=$(cat "$FAKE_CALLS" 2>/dev/null || echo 0)
n=$((n + 1))
echo "$n" > "$FAKE_CALLS"
printf '%s\n' "$@" > "$FAKE_ARGS"
token='ERROR: failed to solve: node:22-slim: failed to resolve source metadata for docker.io/library/node:22-slim: failed to fetch oauth token: Post "https://auth.docker.io/token": unexpected EOF'
dns='ERROR: failed to solve: gcr.io/distroless/cc-debian12:latest: failed to resolve source metadata for gcr.io/distroless/cc-debian12:latest: failed to do request: Head "https://gcr.io/v2/distroless/cc-debian12/manifests/latest": dial tcp: lookup gcr.io: no such host'
memory='ERROR: readdirent /home/user/.docker/contexts/meta/37a8eec1ce19687d132fe29051dca629d164e2c4958ba141d5f4133a33f0688f: cannot allocate memory'
case "$FAKE_MODE" in
  flaky) if [ "$n" -ge 2 ]; then echo "fake docker: built"; exit 0; fi; echo "$token"; exit 1 ;;
  dns) if [ "$n" -ge 2 ]; then echo "fake docker: built"; exit 0; fi; echo "$dns"; exit 1 ;;
  memory) if [ "$n" -ge 2 ]; then echo "fake docker: built"; exit 0; fi; echo "$memory"; exit 1 ;;
  always) echo "$token"; exit 1 ;;
  compile) echo 'src/main.ts(1,1): error TS2304: Cannot find name foo.'; exit 7 ;;
  ok) echo "fake docker: built"; exit 0 ;;
  *) echo "fake docker: unknown FAKE_MODE $FAKE_MODE" >&2; exit 99 ;;
esac
EOF
chmod +x "$work/bin/docker"

failed=0
fail() { echo "FAIL $case_name: $*"; failed=1; }

# run_case <mode> [component]: runs the script for the component, tower by
# default, with the fake, leaving its exit code in $code, the fake's call count
# in $calls, and the images file's line count in $listed.
run_case() {
  rm -f "$work/calls" "$work/images" "$work/out" "$work/args"
  : > "$work/images"
  set +e
  FAKE_MODE="$1" FAKE_CALLS="$work/calls" FAKE_ARGS="$work/args" PATH="$work/bin:$PATH" \
    FLAI_KLUSTER_TAG=test FLAI_KLUSTER_IMAGES="$work/images" \
    KLUSTER_BUILD_ATTEMPTS=3 KLUSTER_BUILD_RETRY_DELAY=0 \
    sh "$script" "${2:-tower}" > "$work/out" 2>&1
  code=$?
  set -e
  calls=$(cat "$work/calls" 2>/dev/null || echo 0)
  listed=$(wc -l < "$work/images" | tr -d ' ')
}

case_name="dropped token call, then a pass: retried and listed once"
run_case flaky
[ "$code" -eq 0 ] || fail "exit $code, want 0"
[ "$calls" -eq 2 ] || fail "docker build called $calls times, want 2"
[ "$listed" -eq 1 ] || fail "images file lists $listed lines, want 1"
[ "$failed" -eq 0 ] && echo "ok   $case_name"

[ "$failed" -eq 0 ] || { cat "$work/out"; exit 1; }
case_name="dropped token call every time: fails after KLUSTER_BUILD_ATTEMPTS, nothing listed"
run_case always
[ "$code" -ne 0 ] || fail "exit 0, want non-zero"
[ "$calls" -eq 3 ] || fail "docker build called $calls times, want 3"
[ "$listed" -eq 0 ] || fail "images file lists $listed lines, want 0"
[ "$failed" -eq 0 ] && echo "ok   $case_name"

[ "$failed" -eq 0 ] || { cat "$work/out"; exit 1; }
case_name="DNS lookup fails (no such host), then a pass: retried and listed once (I-0053)"
run_case dns
[ "$code" -eq 0 ] || fail "exit $code, want 0"
[ "$calls" -eq 2 ] || fail "docker build called $calls times, want 2"
[ "$listed" -eq 1 ] || fail "images file lists $listed lines, want 1"
[ "$failed" -eq 0 ] && echo "ok   $case_name"

[ "$failed" -eq 0 ] || { cat "$work/out"; exit 1; }
case_name="host short of memory (cannot allocate memory), then a pass: retried and listed once (I-0097)"
run_case memory
[ "$code" -eq 0 ] || fail "exit $code, want 0"
[ "$calls" -eq 2 ] || fail "docker build called $calls times, want 2"
[ "$listed" -eq 1 ] || fail "images file lists $listed lines, want 1"
[ "$failed" -eq 0 ] && echo "ok   $case_name"

[ "$failed" -eq 0 ] || { cat "$work/out"; exit 1; }
case_name="compile error: fails at once with the build's exit code"
run_case compile
[ "$code" -eq 7 ] || fail "exit $code, want 7"
[ "$calls" -eq 1 ] || fail "docker build called $calls times, want 1"
[ "$listed" -eq 0 ] || fail "images file lists $listed lines, want 0"
[ "$failed" -eq 0 ] && echo "ok   $case_name"

[ "$failed" -eq 0 ] || { cat "$work/out"; exit 1; }
case_name="hook: built from chart/hook as authstar-chart-hook under the same tag, and listed"
run_case ok hook
[ "$code" -eq 0 ] || fail "exit $code, want 0"
[ "$(cat "$work/images")" = docker.io/bytepunx/authstar-chart-hook:test ] \
  || fail "images file lists '$(cat "$work/images")', want docker.io/bytepunx/authstar-chart-hook:test"
grep -qx chart/hook/Dockerfile "$work/args" || fail "docker build was not given -f chart/hook/Dockerfile: $(tr '\n' ' ' < "$work/args")"
[ "$(tail -n 1 "$work/args")" = chart/hook ] || fail "docker build's context is '$(tail -n 1 "$work/args")', want chart/hook"
[ "$failed" -eq 0 ] && echo "ok   $case_name"

[ "$failed" -eq 0 ] || { cat "$work/out"; exit 1; }
case_name="unknown component: refused, naming hook among the choices"
run_case ok nope
[ "$code" -eq 2 ] || fail "exit $code, want 2"
grep -q 'portcullis, hook' "$work/out" || fail "the refusal does not name hook: $(cat "$work/out")"
[ "$failed" -eq 0 ] && echo "ok   $case_name"

[ "$failed" -eq 0 ] || { cat "$work/out"; exit 1; }
