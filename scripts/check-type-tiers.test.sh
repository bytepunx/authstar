#!/usr/bin/env sh
# Behavior test for check-type-tiers.sh against package.json files written to a temporary directory.
# A check script with a vitest-only test is I-0009 as it stood: web's and steward's npm test never type-checked.
# Needs node only; no node_modules.
set -eu
cd "$(dirname "$0")/.."
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT INT TERM
failed=0

# Writes the scripts object $2 (JSON) as the package.json of project $1 under $tmp.
pkg() {
  mkdir -p "$tmp/$1"
  printf '{ "name": "%s", "scripts": %s }\n' "$1" "$2" > "$tmp/$1/package.json"
}

# case <description> <project> <expected exit>: when the exit is 1, stderr must name the project.
case_() {
  desc="$1"; project="$2"; want="$3"
  set +e
  sh scripts/check-type-tiers.sh "$tmp/$project/package.json" >"$tmp/out" 2>"$tmp/err"
  got=$?
  set -e
  ok=1
  [ "$got" -eq "$want" ] || ok=0
  if [ "$want" -eq 1 ]; then
    grep -q "check-type-tiers.sh: $tmp/$project has a check script that its npm test never runs" "$tmp/err" || ok=0
  fi
  if [ "$ok" -eq 1 ]; then
    echo "ok: $desc"
  else
    echo "FAIL: $desc (exit $got, want $want)" >&2
    sed 's/^/  /' "$tmp/err" >&2
    failed=1
  fi
}

check='"check": "svelte-kit sync && svelte-check --tsconfig ./tsconfig.json"'

pkg vitest-only "{ $check, \"test:behavior\": \"vitest run\", \"test\": \"npm run test:behavior && npm run test:e2e\", \"test:e2e\": \"playwright test\" }"
case_ "a check its vitest-only npm test never runs fails naming the project (I-0009)" vitest-only 1

pkg pretest "{ $check, \"pretest\": \"npm run check\", \"test:behavior\": \"vitest run\", \"test\": \"npm run test:behavior\" }"
case_ "a pretest of npm run check passes" pretest 0

pkg via-run "{ $check, \"test:types\": \"npm run check\", \"test\": \"npm run test:types && vitest run\" }"
case_ "a check reached through npm run from test passes" via-run 0

pkg via-pre "{ $check, \"pretest:behavior\": \"npm run check\", \"test:behavior\": \"vitest run\", \"test\": \"npm run test:behavior\" }"
case_ "a check reached through the pre script of an npm run step passes" via-pre 0

pkg no-check '{ "test": "vitest run" }'
case_ "a project with no check script passes" no-check 0

pkg unrelated "{ $check, \"build\": \"npm run check\", \"test\": \"vitest run\" }"
case_ "a check reached only from a script npm test never runs fails" unrelated 1

exit "$failed"
