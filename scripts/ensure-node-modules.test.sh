#!/usr/bin/env sh
# Reproduces I-0099: a story's fresh worktree has no node_modules, and the npm test tiers
# stopped on it with "run make install". In a temporary root holding this repository's
# test.sh, integration.sh, lib-projects.sh, and check-install-scripts.sh, with stub npm, npx,
# and docker on PATH and the projects `demo` and `pw` (a Playwright project) holding a
# lockfile and no node_modules, it checks that:
# - test.sh and integration.sh install a project with no node_modules, then run its tier;
# - a second run installs nothing, and a run after the lockfile changes installs again;
# - a node_modules with no lockfile record, as CI's own npm ci leaves, is trusted as it is;
# - a Playwright project gets chromium after its npm ci;
# - an npm ci that fails stops the tier before its tests and leaves no record.
#
# Usage: sh scripts/ensure-node-modules.test.sh   (scripts/test.sh scripts runs it)
# Needs node, no network, no Docker.
set -eu
root="$(cd "$(dirname "$0")/.." && pwd)"
tmp="$(mktemp -d "${TMPDIR:-/tmp}/ensure-node-modules-test.XXXXXX")"
trap 'rm -rf "$tmp"' EXIT INT TERM

fail() {
  echo "ensure-node-modules.test: FAIL: $*" >&2
  exit 1
}

work="$tmp/root"
bin="$tmp/bin"
calls="$tmp/calls"
mkdir -p "$work/scripts" "$work/demo" "$work/pw" "$bin"
cp "$root/scripts/test.sh" "$root/scripts/integration.sh" "$root/scripts/check-install-scripts.sh" "$work/scripts/"
# The real lib-projects.sh, with the project lists narrowed to the two test projects.
cp "$root/scripts/lib-projects.sh" "$work/scripts/lib-projects.sh"
cat >> "$work/scripts/lib-projects.sh" <<'EOF'
NODE_PROJECTS="demo pw"
PLAYWRIGHT_PROJECTS="pw"
INTEGRATION_PROJECTS="demo"
EOF
# test.sh's repository checks are not under test here.
for check in check-e2e-tiers check-type-tiers check-integration-tiers check-accepted-landed; do
  printf '#!/usr/bin/env sh\nexit 0\n' > "$work/scripts/$check.sh"
done
echo '{"lockfileVersion": 3, "v": 1}' > "$work/demo/package-lock.json"
echo '{"lockfileVersion": 3, "v": 1}' > "$work/pw/package-lock.json"

# Stubs log each call as `<project> <command> <args>` to $calls.
cat > "$bin/npm" <<'EOF'
#!/usr/bin/env sh
echo "$(basename "$PWD") npm $*" >> "$CALLS"
case "$1" in
  ci)
    [ -z "${FAIL_CI:-}" ] || exit 1
    rm -rf node_modules && mkdir node_modules ;;
  install-scripts) echo '{"allowScripts": []}' ;;
esac
EOF
cat > "$bin/npx" <<'EOF'
#!/usr/bin/env sh
echo "$(basename "$PWD") npx $*" >> "$CALLS"
EOF
cat > "$bin/docker" <<'EOF'
#!/usr/bin/env sh
exit 0
EOF
chmod +x "$bin/npm" "$bin/npx" "$bin/docker" "$work/scripts/"*.sh
PATH="$bin:$PATH"
CALLS="$calls"
export PATH CALLS

# Runs a script of the temporary root with a fresh call log; its output goes to $tmp/out.
run() {
  : > "$calls"
  (cd "$work" && sh "$@") > "$tmp/out" 2>&1
}

# The npm and npx calls the last run made, but check-install-scripts.sh's, one per line.
made() {
  grep -v 'install-scripts' "$calls" || true
}

expect_calls() {
  want="$1"; what="$2"
  got="$(made)"
  [ "$got" = "$want" ] || fail "$what: want calls:
$want
got:
$got
output:
$(cat "$tmp/out")"
}

# 1. No node_modules: the tier installs, then tests, where it exited 2 before (I-0099).
run scripts/test.sh demo || fail "test.sh demo with no node_modules exited $?: $(cat "$tmp/out")"
expect_calls "demo npm ci --no-audit --no-fund
demo npm test" "test.sh with no node_modules"
grep -q 'demo npm install-scripts ls --json' "$calls" || fail "check-install-scripts.sh did not run after npm ci"
[ -f "$work/demo/node_modules/.authstar-lockfile" ] || fail "the install recorded no lockfile"

# 2. Installed, lockfile unchanged: no second install.
run scripts/test.sh demo || fail "second test.sh demo exited $?: $(cat "$tmp/out")"
expect_calls "demo npm test" "test.sh with an unchanged lockfile"

# 3. The lockfile changed, as after a sync that brought a dependency bump: install again.
echo '{"lockfileVersion": 3, "v": 2}' > "$work/demo/package-lock.json"
run scripts/test.sh demo || fail "test.sh demo after a lockfile change exited $?: $(cat "$tmp/out")"
expect_calls "demo npm ci --no-audit --no-fund
demo npm test" "test.sh after a lockfile change"
run scripts/test.sh demo || fail "test.sh demo after the reinstall exited $?: $(cat "$tmp/out")"
expect_calls "demo npm test" "test.sh after the reinstall"

# 4. A node_modules with no record, as CI's own npm ci leaves: trusted as it is.
rm "$work/demo/node_modules/.authstar-lockfile"
echo '{"lockfileVersion": 3, "v": 3}' > "$work/demo/package-lock.json"
run scripts/test.sh demo || fail "test.sh demo with an unrecorded node_modules exited $?: $(cat "$tmp/out")"
expect_calls "demo npm test" "test.sh with an unrecorded node_modules"

# 5. A Playwright project gets chromium after its npm ci.
run scripts/test.sh pw || fail "test.sh pw exited $?: $(cat "$tmp/out")"
expect_calls "pw npm ci --no-audit --no-fund
pw npx playwright install chromium
pw npm test" "test.sh for a Playwright project"

# 6. The integration tier installs a project with no node_modules too.
rm -rf "$work/demo/node_modules"
run scripts/integration.sh demo || fail "integration.sh demo with no node_modules exited $?: $(cat "$tmp/out")"
expect_calls "demo npm ci --no-audit --no-fund
demo npm run test:integration" "integration.sh with no node_modules"

# 7. An npm ci that fails stops the tier before its tests and records nothing.
rm -rf "$work/demo/node_modules"
if (FAIL_CI=1 && export FAIL_CI && run scripts/test.sh demo); then fail "test.sh demo passed though npm ci failed"; fi
expect_calls "demo npm ci --no-audit --no-fund" "test.sh with a failing npm ci"
[ ! -f "$work/demo/node_modules/.authstar-lockfile" ] || fail "a failed install recorded a lockfile"

echo "ensure-node-modules.test: ok"
