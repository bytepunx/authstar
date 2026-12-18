#!/usr/bin/env sh
# Replays I-0113 through git itself: in a temporary repository holding this repository's
# .gitattributes and merge drivers, configured by install-merge-drivers.sh, S-0131's branch adds
# a `rust` package to both release-please files, a crates.io section to docs/operators/index.md,
# and a layout line to clients/README.md; S-0132's branch, from the same base, adds a `go`
# package, a Go-module section, and a line at the same places. Rebasing S-0132's branch onto
# S-0131's must end clean, keeping both sides' additions, with valid JSON, and so must
# `git merge-tree --write-tree`, which flai's trial merges use. A branch that changes a line
# S-0131's changed must still stop on a conflict, and a clone without the drivers configured
# must still conflict on the pair, as before.
#
# Usage: sh scripts/merge-drivers.test.sh   (scripts/test.sh scripts runs it)
# Needs git and node, no network.
# shellcheck disable=SC2016 # the node -e programs' ${...} are JavaScript template literals
set -eu
root="$(cd "$(dirname "$0")/.." && pwd)"
tmp="$(mktemp -d "${TMPDIR:-/tmp}/merge-drivers-test.XXXXXX")"
trap 'rm -rf "$tmp"' EXIT INT TERM

fail() {
  echo "merge-drivers.test: FAIL: $*" >&2
  exit 1
}

g() {
  git -C "$repo" -c user.name=test -c user.email=test@example.invalid -c commit.gpgsign=false \
    -c core.hooksPath=/dev/null "$@"
}

# Writes the base tree, shaped like the files as they stood before S-0131 and S-0132.
write_base() {
  mkdir -p "$1/clients" "$1/docs/operators" "$1/scripts"
  cp "$root/.gitattributes" "$1/.gitattributes"
  cp "$root/scripts/merge-json.mjs" "$root/scripts/merge-sibling-additions.sh" "$1/scripts/"
  cat > "$1/clients/release-please-config.json" <<'EOF'
{
  "separate-pull-requests": true,
  "packages": {
    "typescript/core": {
      "release-type": "node",
      "component": "core"
    },
    "typescript/nestjs": {
      "release-type": "node",
      "component": "nestjs"
    }
  }
}
EOF
  cat > "$1/clients/.release-please-manifest.json" <<'EOF'
{
  "typescript/core": "2.1.0",
  "typescript/nestjs": "0.0.0"
}
EOF
  cat > "$1/docs/operators/index.md" <<'EOF'
# authstar for operators

## Publishing the client packages to npm

Release-please opens one pull request per package.

## The dashboard

Run `flai dashboard`.
EOF
  cat > "$1/clients/README.md" <<'EOF'
# clients

## Layout

```text
typescript/  @bytepunx/authstar-*   -- the npm workspace
```

## Contract

Every client verifies the internal JWT.
EOF
}

# add_package <dir> <key> <release-type> <component>: adds a package to both release-please files.
add_package() {
  node -e '
    const fs = require("fs");
    const [dir, key, type, component] = process.argv.slice(1);
    const config = `${dir}/clients/release-please-config.json`;
    const manifest = `${dir}/clients/.release-please-manifest.json`;
    const c = JSON.parse(fs.readFileSync(config, "utf8"));
    c.packages[key] = { "release-type": type, component };
    fs.writeFileSync(config, JSON.stringify(c, null, 2) + "\n");
    const m = JSON.parse(fs.readFileSync(manifest, "utf8"));
    m[key] = "0.0.0";
    fs.writeFileSync(manifest, JSON.stringify(m, null, 2) + "\n");
  ' "$@"
}

# add_section <dir> <heading> <text>: adds a section before `## The dashboard`.
add_section() {
  node -e '
    const fs = require("fs");
    const [dir, heading, text] = process.argv.slice(1);
    const f = `${dir}/docs/operators/index.md`;
    const s = fs.readFileSync(f, "utf8");
    fs.writeFileSync(f, s.replace("## The dashboard\n", `## ${heading}\n\n${text}\n\n## The dashboard\n`));
  ' "$@"
}

# add_layout <dir> <line>: adds a line at the end of the layout block.
add_layout() {
  node -e '
    const fs = require("fs");
    const [dir, line] = process.argv.slice(1);
    const f = `${dir}/clients/README.md`;
    const s = fs.readFileSync(f, "utf8");
    fs.writeFileSync(f, s.replace("```\n\n## Contract", `${line}\n\`\`\`\n\n## Contract`));
  ' "$@"
}

# new_repo <name> <configure: yes|no>: a repository with the base commit on main, S-0131's
# additions on story/S-0131 and S-0132's on story/S-0132, both from the base.
new_repo() {
  repo="$tmp/$1"
  mkdir -p "$repo"
  git init -q -b main "$repo"
  if [ "$2" = yes ]; then
    sh "$root/scripts/install-merge-drivers.sh" "$repo/.git" 2>/dev/null
  fi
  write_base "$repo"
  g add -A
  g commit -q -m base
  g checkout -q -b story/S-0131
  add_package "$repo" rust rust rust
  add_section "$repo" "Publishing the Rust client crate to crates.io" "Release-please tags rust-v*."
  add_layout "$repo" "rust/        authstar-client   -- one crate"
  g commit -q -am "S-0131 adds the rust client"
  g checkout -q -b story/S-0132 main
  add_package "$repo" go go clients/go
  add_section "$repo" "Publishing the Go module" "Release-please tags clients/go/v*."
  add_layout "$repo" "go/          github.com/bytepunx/authstar/clients/go -- one module"
  g commit -q -am "S-0132 adds the go client"
}

# check_both <tree-ish>: both sides' additions are in the tree, in order, with no markers.
check_both() {
  for f in clients/release-please-config.json clients/.release-please-manifest.json; do
    g show "$1:$f" > "$tmp/json"
    node -e '
      const fs = require("fs");
      const [file, name] = process.argv.slice(1);
      const v = JSON.parse(fs.readFileSync(file, "utf8"));
      const keys = Object.keys(v.packages || v);
      const want = ["typescript/core", "typescript/nestjs", "rust", "go"];
      if (JSON.stringify(keys) !== JSON.stringify(want)) {
        console.error(`${name}: keys ${JSON.stringify(keys)}, want ${JSON.stringify(want)}`);
        process.exit(1);
      }
    ' "$tmp/json" "$f" || fail "$1: $f does not hold rust then go"
  done
  g show "$1:docs/operators/index.md" > "$tmp/ops"
  if grep -q '^<<<<<<<\|^>>>>>>>' "$tmp/ops"; then fail "$1: docs/operators/index.md has conflict markers"; fi
  headings="$(grep '^## ' "$tmp/ops" | tr '\n' '|')"
  [ "$headings" = "## Publishing the client packages to npm|## Publishing the Rust client crate to crates.io|## Publishing the Go module|## The dashboard|" ] ||
    fail "$1: docs/operators/index.md sections are $headings"
  awk 'NR > 1 && /^## / && prev != "" { bad = 1 } { prev = $0 } END { exit bad }' "$tmp/ops" ||
    fail "$1: docs/operators/index.md has a heading with no blank line before it"
  awk 'prev == "" && $0 == "" && NR > 1 { bad = 1 } { prev = $0 } END { exit bad }' "$tmp/ops" ||
    fail "$1: docs/operators/index.md has two blank lines in a row"
  g show "$1:clients/README.md" > "$tmp/readme"
  if grep -q '^<<<<<<<\|^>>>>>>>' "$tmp/readme"; then fail "$1: clients/README.md has conflict markers"; fi
  grep -A1 '^rust/' "$tmp/readme" | grep -q '^go/' || fail "$1: clients/README.md does not list rust/ then go/"
}

# 1. I-0113 replayed: the rebase of S-0132 onto S-0131 ends clean, with both sides kept.
new_repo drivers yes
for f in clients/release-please-config.json clients/.release-please-manifest.json docs/operators/index.md clients/README.md; do
  want=authstar-sibling
  case "$f" in *.json) want=authstar-json ;; esac
  got="$(g check-attr merge -- "$f" | sed 's/.*: merge: //')"
  [ "$got" = "$want" ] || fail "$f has merge attribute $got, want $want"
done
original="$(g rev-parse story/S-0132)"
g rebase -q story/S-0131 story/S-0132 > "$tmp/rebase.log" 2>&1 || {
  cat "$tmp/rebase.log" >&2
  fail "rebasing S-0132 onto S-0131 stopped, with the drivers configured"
}
check_both story/S-0132

# 2. flai's trial merge, git merge-tree --write-tree, settles the same pair.
g checkout -q main
tree="$(g merge-tree --write-tree story/S-0131 "$original")" || fail "git merge-tree --write-tree conflicts on the pair, with the drivers configured"
check_both "$(echo "$tree" | head -n1)"

# 3. A line both branches changed still stops the rebase on a conflict.
g checkout -q -b story/S-0199 main
sed 's/Release-please opens one pull request per package./Release-please opens one pull request for all packages./' "$repo/docs/operators/index.md" > "$tmp/changed"
cp "$tmp/changed" "$repo/docs/operators/index.md"
node -e '
  const fs = require("fs");
  const f = process.argv[1];
  const c = JSON.parse(fs.readFileSync(f, "utf8"));
  c.packages["typescript/core"].component = "authstar-core";
  fs.writeFileSync(f, JSON.stringify(c, null, 2) + "\n");
' "$repo/clients/release-please-config.json"
g commit -q -am "S-0199 changes lines"
g checkout -q -b story/S-0198 main
sed 's/Release-please opens one pull request per package./Release-please opens a pull request per package./' "$repo/docs/operators/index.md" > "$tmp/changed"
cp "$tmp/changed" "$repo/docs/operators/index.md"
node -e '
  const fs = require("fs");
  const f = process.argv[1];
  const c = JSON.parse(fs.readFileSync(f, "utf8"));
  c.packages["typescript/core"].component = "core-client";
  fs.writeFileSync(f, JSON.stringify(c, null, 2) + "\n");
' "$repo/clients/release-please-config.json"
g commit -q -am "S-0198 changes the same lines"
if g rebase -q story/S-0199 story/S-0198 > "$tmp/rebase.log" 2>&1; then
  fail "rebasing two changes of one line ended clean; a driver guessed"
fi
conflicted="$(g diff --name-only --diff-filter=U | sort | tr '\n' ' ')"
[ "$conflicted" = "clients/release-please-config.json docs/operators/index.md " ] ||
  fail "a changed line left these paths conflicted: $conflicted"
grep -q '^<<<<<<< ' "$repo/docs/operators/index.md" || fail "docs/operators/index.md has no conflict markers"
grep -q '^<<<<<<< ' "$repo/clients/release-please-config.json" || fail "clients/release-please-config.json has no conflict markers"
g rebase --abort

# 4. Without the drivers configured, the pair conflicts as before: the cause I-0113 describes.
new_repo plain no
if g rebase -q story/S-0131 story/S-0132 > "$tmp/rebase.log" 2>&1; then
  fail "rebasing S-0132 onto S-0131 ended clean with no driver configured; the test no longer reproduces I-0113"
fi
g rebase --abort

echo "merge-drivers.test: ok" >&2
