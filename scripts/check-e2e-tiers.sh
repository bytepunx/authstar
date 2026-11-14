#!/usr/bin/env sh
# Fails when an npm project has a `test:e2e` script that its `npm test` never reaches,
# so `scripts/test.sh` (and with it `flai test` and the close-out) would skip its e2e tier (I-0017).
# Follows the `npm run <name>` and `npm test` steps of each `test` script; needs node, not node_modules.
set -eu
cd "$(dirname "$0")/.."
. scripts/lib-projects.sh

# Prints "skip" for a project with no test:e2e, "ok" when its test script reaches it, else "missing".
reaches_e2e='
const scripts = require(require("path").resolve(process.argv[1])).scripts || {};
if (!scripts["test:e2e"]) { console.log("skip"); process.exit(0); }
const step = /\bnpm\s+(?:run(?:-script)?\s+([^\s&|;()]+)|(?:test|tst|t)(?=$|[\s&|;()]))/g;
const seen = new Set();
const queue = ["test"];
while (queue.length > 0) {
  const name = queue.shift();
  if (seen.has(name)) continue;
  seen.add(name);
  for (const m of (scripts[name] || "").matchAll(step)) queue.push(m[1] || "test");
}
console.log(seen.has("test:e2e") ? "ok" : "missing");
'

missing=""
for p in $NODE_PROJECTS; do
  verdict="$(node -e "$reaches_e2e" "$p/package.json")"
  if [ "$verdict" = "missing" ]; then
    echo "check-e2e-tiers.sh: $p has a test:e2e script that its npm test never runs; add npm run test:e2e to the test script in $p/package.json" >&2
    missing="$missing $p"
  fi
done
[ -z "$missing" ] || exit 1
echo "check-e2e-tiers.sh: every npm project's npm test runs its test:e2e"
