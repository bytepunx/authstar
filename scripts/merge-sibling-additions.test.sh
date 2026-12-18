#!/usr/bin/env sh
# Behavior test for merge-sibling-additions.sh, called directly as git calls a merge driver,
# on files in a temporary directory. Case 1 is I-0113 as S-0131 and S-0132 met it in
# docs/operators/index.md: each added a publishing section after the npm one, at the same place.
# Needs git; lints case 1's result with the repository's markdownlint-cli2 when npx has it
# cached, and checks its structure either way. Touches nothing outside its temporary directory.
# The fixtures' backticks are markdown code spans, not command substitutions.
# shellcheck disable=SC2016
set -eu
cd "$(dirname "$0")/.."
root="$(pwd)"
driver="$root/scripts/merge-sibling-additions.sh"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT INT TERM
failed=0
GIT_CONFIG_GLOBAL=/dev/null
GIT_CONFIG_NOSYSTEM=1
export GIT_CONFIG_GLOBAL GIT_CONFIG_NOSYSTEM

fail() {
  echo "FAIL: $1" >&2
  failed=1
}

# Runs the driver on case $1's base, ours, and theirs, with path $2; prints its exit code.
merge() {
  cp "$tmp/$1.ours" "$tmp/$1.result"
  rc=0
  "$driver" "$tmp/$1.base" "$tmp/$1.result" "$tmp/$1.theirs" "$2" 2> "$tmp/$1.stderr" || rc=$?
  echo "$rc"
}

has_markers() {
  grep -Eq '^(<<<<<<<|=======|>>>>>>>)( |$)' "$1"
}

# --- Case 1: I-0113, two sections added after the npm section. ---------------------------
npm_section='# Operators

## Publishing the client packages to npm

Each TypeScript client package is published to npm by its own workflow.

| Package | Release tag |
|---------|-------------|
| `@bytepunx/authstar-core` | `core-v*` |
'
dashboard_section='## The dashboard

`flai dashboard` runs the system-flow dashboard for this project.
'
crates_section='## Publishing the Rust client crate to crates.io

The Rust client crate is published to crates.io by `publish-rust.yml`. The operator'"'"'s steps, once:

1. Sign in to crates.io.
2. Publish the first version.
'
go_section='## Publishing the Go module

The Go module needs no registry account, no secret, and no setup.
'
printf '%s\n%s' "$npm_section" "$dashboard_section" > "$tmp/c1.base"
printf '%s\n%s\n%s' "$npm_section" "$crates_section" "$dashboard_section" > "$tmp/c1.ours"
printf '%s\n%s\n%s' "$npm_section" "$go_section" "$dashboard_section" > "$tmp/c1.theirs"
printf '%s\n%s\n%s\n%s' "$npm_section" "$crates_section" "$go_section" "$dashboard_section" > "$tmp/c1.want"

rc="$(merge c1 docs/operators/index.md)"
if [ "$rc" != 0 ]; then
  fail "case 1: two added sections: driver exited $rc, want 0: $(cat "$tmp/c1.stderr")"
elif has_markers "$tmp/c1.result"; then
  fail "case 1: two added sections: result holds conflict markers"
elif ! cmp -s "$tmp/c1.want" "$tmp/c1.result"; then
  fail "case 1: two added sections: result is not ours' section then theirs':
$(diff "$tmp/c1.want" "$tmp/c1.result" || :)"
fi
# Structure the lint needs: a blank line above every heading but the first, no two blank lines in a row.
if ! awk 'NR > 1 && /^#/ && prev !~ /^$/ { bad = 1 } /^$/ && prev ~ /^$/ && NR > 1 { bad = 1 } { prev = $0 } END { exit bad }' "$tmp/c1.result"; then
  fail "case 1: two added sections: a heading has no blank line above it, or two blank lines meet"
fi
if command -v npx > /dev/null 2>&1 && npx --offline --yes markdownlint-cli2@0.18.1 --help > /dev/null 2>&1; then
  mkdir "$tmp/lint"
  cp "$root/.markdownlint.yaml" "$tmp/lint/.markdownlint.yaml"
  cp "$tmp/c1.result" "$tmp/lint/index.md"
  if ! (cd "$tmp/lint" && npx --offline --yes markdownlint-cli2@0.18.1 index.md > "$tmp/lint.out" 2>&1); then
    fail "case 1: two added sections: the markdown lint fails on the result:
$(cat "$tmp/lint.out")"
  fi
else
  echo "merge-sibling-additions.test: markdownlint-cli2@0.18.1 is not in npx's cache; case 1 checked by structure only" >&2
fi

# --- Case 2: two rows added at the end of one table. --------------------------------------
printf '| Package | Tag |\n|---|---|\n| core | core-v* |\n\nAfter.\n' > "$tmp/c2.base"
printf '| Package | Tag |\n|---|---|\n| core | core-v* |\n| rust | rust-v* |\n\nAfter.\n' > "$tmp/c2.ours"
printf '| Package | Tag |\n|---|---|\n| core | core-v* |\n| go | clients/go/v* |\n\nAfter.\n' > "$tmp/c2.theirs"
printf '| Package | Tag |\n|---|---|\n| core | core-v* |\n| rust | rust-v* |\n| go | clients/go/v* |\n\nAfter.\n' > "$tmp/c2.want"
rc="$(merge c2 clients/README.md)"
if [ "$rc" != 0 ]; then
  fail "case 2: two added rows: driver exited $rc, want 0: $(cat "$tmp/c2.stderr")"
elif ! cmp -s "$tmp/c2.want" "$tmp/c2.result"; then
  fail "case 2: two added rows: result is not ours' row then theirs':
$(diff "$tmp/c2.want" "$tmp/c2.result" || :)"
fi

# --- Case 3: two items added at the end of a list, at the end of the file. -----------------
printf -- '- core\n- fastify\n' > "$tmp/c3.base"
printf -- '- core\n- fastify\n- rust\n' > "$tmp/c3.ours"
printf -- '- core\n- fastify\n- go\n' > "$tmp/c3.theirs"
printf -- '- core\n- fastify\n- rust\n- go\n' > "$tmp/c3.want"
rc="$(merge c3 scripts/README.md)"
if [ "$rc" != 0 ]; then
  fail "case 3: two added list items: driver exited $rc, want 0: $(cat "$tmp/c3.stderr")"
elif ! cmp -s "$tmp/c3.want" "$tmp/c3.result"; then
  fail "case 3: two added list items: result is not ours' item then theirs':
$(diff "$tmp/c3.want" "$tmp/c3.result" || :)"
fi

# --- Case 4: a line both sides changed differently stops with markers. ---------------------
printf 'Intro.\n\nThe layout is core and fastify.\n\nEnd.\n' > "$tmp/c4.base"
printf 'Intro.\n\nThe layout is core, fastify, and rust.\n\nEnd.\n' > "$tmp/c4.ours"
printf 'Intro.\n\nThe layout is core, fastify, and go.\n\nEnd.\n' > "$tmp/c4.theirs"
rc="$(merge c4 clients/README.md)"
if [ "$rc" != 1 ]; then
  fail "case 4: one line changed on both sides: driver exited $rc, want 1"
elif ! has_markers "$tmp/c4.result"; then
  fail "case 4: one line changed on both sides: result holds no conflict markers"
elif ! grep -q 'and rust\.' "$tmp/c4.result" || ! grep -q 'and go\.' "$tmp/c4.result"; then
  fail "case 4: one line changed on both sides: result does not hold both sides' lines"
elif grep -q '^||||||| ' "$tmp/c4.result"; then
  fail "case 4: one line changed on both sides: result holds the diff3 base part"
fi

# --- Case 5: one settleable hunk and one changed line together still stop. ----------------
printf 'Title.\n\n- core\n\nThe layout is core.\n' > "$tmp/c5.base"
printf 'Title.\n\n- core\n- rust\n\nThe layout is core and rust.\n' > "$tmp/c5.ours"
printf 'Title.\n\n- core\n- go\n\nThe layout is core and go.\n' > "$tmp/c5.theirs"
rc="$(merge c5 clients/README.md)"
if [ "$rc" != 1 ]; then
  fail "case 5: an added line and a changed line: driver exited $rc, want 1"
elif ! has_markers "$tmp/c5.result"; then
  fail "case 5: an added line and a changed line: result holds no conflict markers"
fi

# --- Case 6: changes at different places merge clean. -------------------------------------
printf 'One.\n\nTwo.\n\nThree.\n' > "$tmp/c6.base"
printf 'One, ours.\n\nTwo.\n\nThree.\n' > "$tmp/c6.ours"
printf 'One.\n\nTwo.\n\nThree, theirs.\n' > "$tmp/c6.theirs"
printf 'One, ours.\n\nTwo.\n\nThree, theirs.\n' > "$tmp/c6.want"
rc="$(merge c6 clients/README.md)"
if [ "$rc" != 0 ] || ! cmp -s "$tmp/c6.want" "$tmp/c6.result"; then
  fail "case 6: changes at different places: driver exited $rc or did not keep both"
fi

if [ "$failed" -ne 0 ]; then
  exit 1
fi
echo "merge-sibling-additions.test: ok"
