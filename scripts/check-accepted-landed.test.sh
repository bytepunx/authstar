#!/usr/bin/env sh
# Behavior test for check-accepted-landed.sh against throwaway git repositories in a temporary directory.
# Case 1 is I-0004 as it stood: S-0002's acceptance moved its item to done and held none of
# story/S-0002's commits. Needs git only; touches nothing outside its temporary directory.
set -eu
cd "$(dirname "$0")/.."
check="$(pwd)/scripts/check-accepted-landed.sh"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT INT TERM
failed=0
GIT_CONFIG_GLOBAL=/dev/null
GIT_CONFIG_NOSYSTEM=1
export GIT_CONFIG_GLOBAL GIT_CONFIG_NOSYSTEM

# Writes story $2's item at path $3 with status $4 in repository $1.
item() {
  mkdir -p "$1/$(dirname "$3")"
  printf -- '---\nid: %s\ntype: story\nstatus: %s\n---\n# %s\n' "$2" "$4" "$2" > "$1/$3"
}

# Makes repository $1 on main holding S-0002's open item, and story/S-0002 with one code commit.
repo() {
  r="$1"
  git init -q -b main "$r"
  git -C "$r" config user.name test
  git -C "$r" config user.email test@example.com
  git -C "$r" config commit.gpgsign false
  item "$r" S-0002 wip/kanban/stories/S-0002-widget.md in-progress
  echo base > "$r/README"
  git -C "$r" add -A
  git -C "$r" commit -q -m "chore: start"
  git -C "$r" checkout -q -b story/S-0002
  echo widget > "$r/widget.txt"
  git -C "$r" add widget.txt
  git -C "$r" commit -q -m "feat: [S-0002] add the widget"
  git -C "$r" checkout -q main
}

# Moves S-0002's item to done in the archive and commits it on the branch checked out in $1.
accept() {
  git -C "$1" rm -q wip/kanban/stories/S-0002-widget.md
  item "$1" S-0002 wip/archive/kanban/stories/S-0002-widget.md done
  git -C "$1" add -A
  git -C "$1" commit -q -m "chore: [S-0002] accept and archive"
}

# Commits an unrelated change on the branch checked out in $1, so that main moves on.
other() {
  echo "$2" > "$1/$2.txt"
  git -C "$1" add "$2.txt"
  git -C "$1" commit -q -m "chore: $2"
}

# case_ <description> <repository> <expected exit> [text that stderr must hold]...
case_() {
  desc="$1"; r="$2"; want="$3"; shift 3
  set +e
  (cd "$r" && sh "$check") >"$tmp/out" 2>"$tmp/err"
  got=$?
  set -e
  ok=1
  [ "$got" -eq "$want" ] || ok=0
  for text in "$@"; do
    grep -qF "$text" "$tmp/err" || ok=0
  done
  if [ "$ok" -eq 1 ]; then
    echo "ok: $desc"
  else
    echo "FAIL: $desc (exit $got, want $want)" >&2
    sed 's/^/  /' "$tmp/out" "$tmp/err" >&2
    failed=1
  fi
}

r="$tmp/unlanded"
repo "$r"
accept "$r"
case_ "an acceptance that holds none of story/S-0002's commits fails naming S-0002 (I-0004)" "$r" 1 \
  "check-accepted-landed.sh: S-0002 is done but story/S-0002 holds commits HEAD lacks" \
  "feat: [S-0002] add the widget"

r="$tmp/merged"
repo "$r"
accept "$r"
git -C "$r" merge -q --no-ff -m "merge story/S-0002" story/S-0002
case_ "the same branch merged into main passes" "$r" 0

r="$tmp/rebased"
repo "$r"
other "$r" main-moved
git -C "$r" checkout -q story/S-0002
git -C "$r" rebase -q main
accept "$r"
git -C "$r" checkout -q main
git -C "$r" merge -q --ff-only story/S-0002
case_ "the branch rebased and main fast-forwarded to it, as flai accept lands one, passes" "$r" 0

r="$tmp/stale"
repo "$r"
other "$r" main-moved
git -C "$r" cherry-pick story/S-0002 >/dev/null
accept "$r"
case_ "a stale branch whose commits reached main under other hashes passes" "$r" 0

r="$tmp/cancelled"
repo "$r"
git -C "$r" rm -q wip/kanban/stories/S-0002-widget.md
item "$r" S-0002 wip/archive/kanban/stories/S-0002-widget.md cancelled
git -C "$r" add -A
git -C "$r" commit -q -m "chore: [S-0002] cancel and archive"
case_ "a cancelled story's unmerged branch passes" "$r" 0

r="$tmp/no-branch"
repo "$r"
git -C "$r" merge -q --ff-only story/S-0002
git -C "$r" branch -q -D story/S-0002
accept "$r"
case_ "a repository with no story branch passes" "$r" 0

exit "$failed"
