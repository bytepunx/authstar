#!/usr/bin/env sh
# Fails when an npm project has a `test:integration` script that runs in no test tier: its `npm test`
# never reaches it and no tier in the manifest runs `scripts/integration.sh <project>`, so `flai test`
# and the close-out would never run its integration specs (I-0055).
# Usage: scripts/check-integration-tiers.sh [manifest]
#   manifest defaults to system-flow.yaml at the repository root. Needs node, not node_modules or Docker.
set -eu
cd "$(dirname "$0")/.."
. scripts/lib-projects.sh
manifest="${1:-system-flow.yaml}"
[ -f "$manifest" ] || { echo "check-integration-tiers.sh: no manifest at $manifest" >&2; exit 2; }

# Prints "skip" for a project with no test:integration, "ok" when its test script reaches it, else "missing".
reaches_integration='
const scripts = require(require("path").resolve(process.argv[1])).scripts || {};
if (!scripts["test:integration"]) { console.log("skip"); process.exit(0); }
const step = /\bnpm\s+(?:run(?:-script)?\s+([^\s&|;()]+)|(?:test|tst|t)(?=$|[\s&|;()]))/g;
const seen = new Set();
const queue = ["test"];
while (queue.length > 0) {
  const name = queue.shift();
  if (seen.has(name)) continue;
  seen.add(name);
  for (const m of (scripts[name] || "").matchAll(step)) queue.push(m[1] || "test");
}
console.log(seen.has("test:integration") ? "ok" : "missing");
'

# Prints the projects the manifest's tiers run scripts/integration.sh for, one per line.
# flai writes each tier's command as a flow sequence: `command: [scripts/integration.sh, tower]`.
tiered_projects='
const text = require("fs").readFileSync(process.argv[1], "utf8");
const line = /^\s*-?\s*command:\s*\[\s*["\x27]?scripts\/integration\.sh["\x27]?\s*,([^\]]*)\]/gm;
for (const m of text.matchAll(line)) {
  for (const arg of m[1].split(",")) {
    const name = arg.trim().replace(/^["\x27]|["\x27]$/g, "");
    if (name) console.log(name);
  }
}
'

tiered="$(node -e "$tiered_projects" "$manifest")"
missing=""
for p in $INTEGRATION_PROJECTS; do
  verdict="$(node -e "$reaches_integration" "$p/package.json")"
  [ "$verdict" = "missing" ] || continue
  if printf '%s\n' "$tiered" | grep -qxF "$p"; then continue; fi
  echo "check-integration-tiers.sh: $p has a test:integration script that runs in no test tier; add a $p-integration tier running [scripts/integration.sh, $p] to $manifest, or npm run test:integration to the test script in $p/package.json" >&2
  missing="$missing $p"
done
[ -z "$missing" ] || exit 1
echo "check-integration-tiers.sh: every npm project's test:integration runs in a test tier"
