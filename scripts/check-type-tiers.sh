#!/usr/bin/env sh
# Fails when an npm project has a `check` script (its type check) that its `npm test` never reaches,
# so `scripts/test.sh` (and with it `flai test` and the close-out) would pass a type error (I-0009).
# Follows `npm test`'s steps, `pretest` and `posttest` included, through each `npm run <name>`
# (with its `pre<name>` and `post<name>`) and `npm test`; needs node, not node_modules.
# Takes package.json paths as arguments; with none, checks every project in lib-projects.sh.
set -eu
cd "$(dirname "$0")/.."
. scripts/lib-projects.sh

# Prints "skip" for a package with no check script, "ok" when npm test reaches it, else "missing".
reaches_check='
const scripts = require(require("path").resolve(process.argv[1])).scripts || {};
if (!scripts.check) { console.log("skip"); process.exit(0); }
const step = /\bnpm\s+(?:run(?:-script)?\s+([^\s&|;()]+)|(?:test|tst|t)(?=$|[\s&|;()]))/g;
const lifecycle = (name) => ["pre" + name, name, "post" + name];
const seen = new Set();
const queue = lifecycle("test");
while (queue.length > 0) {
  const name = queue.shift();
  if (seen.has(name) || !scripts[name]) continue;
  seen.add(name);
  for (const m of scripts[name].matchAll(step)) queue.push(...lifecycle(m[1] || "test"));
}
console.log(seen.has("check") ? "ok" : "missing");
'

if [ "$#" -eq 0 ]; then
  for p in $NODE_PROJECTS; do set -- "$@" "$p/package.json"; done
fi

missing=""
for pkg in "$@"; do
  dir="$(dirname "$pkg")"
  verdict="$(node -e "$reaches_check" "$pkg")"
  if [ "$verdict" = "missing" ]; then
    echo "check-type-tiers.sh: $dir has a check script that its npm test never runs; add \"pretest\": \"npm run check\" to $dir/package.json" >&2
    missing="$missing $dir"
  fi
done
[ -z "$missing" ] || exit 1
echo "check-type-tiers.sh: every npm project's npm test runs its check"
