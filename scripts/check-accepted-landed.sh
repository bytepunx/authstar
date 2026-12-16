#!/usr/bin/env sh
# Fails when a done story's local branch holds a commit whose change main lacks: the story was
# accepted and archived but its code never reached main, as S-0002's and S-0004's did (I-0004).
# Compares patches, as git cherry does, not hashes, so a branch flai accept rebased before it
# fast-forwarded main passes. Reads local story/S-nnnn branches only: a remote-tracking ref may be a
# stale pre-rebase push whose rebased commits are on main. Cancelled and open stories are left out,
# and a clone with no story branch, as CI's, passes.
# Usage: scripts/check-accepted-landed.sh [main-ref]
#   main-ref defaults to HEAD. Runs in the repository the current directory is in. Needs git only.
set -eu
cd "$(git rev-parse --show-toplevel)"
main="${1:-HEAD}"
git rev-parse --verify --quiet "$main^{commit}" >/dev/null || { echo "check-accepted-landed.sh: no commit at $main" >&2; exit 2; }

# Prints the status in the front matter of the story file $1.
story_status() {
  awk 'NR == 1 && $0 != "---" { exit } NR > 1 && $0 == "---" { exit } /^status:/ { print $2; exit }' "$1"
}

# Prints the path of story $1's item, open or archived, or nothing.
story_file() {
  for f in "wip/kanban/stories/$1-"*.md "wip/kanban/stories/$1.md" \
    "wip/archive/kanban/stories/$1-"*.md "wip/archive/kanban/stories/$1.md"; do
    [ -f "$f" ] && { echo "$f"; return 0; }
  done
  return 0
}

checked=0
unlanded=""
for branch in $(git for-each-ref --format='%(refname:short)' 'refs/heads/story/S-*'); do
  id="${branch#story/}"
  file="$(story_file "$id")"
  [ -n "$file" ] || continue
  [ "$(story_status "$file")" = "done" ] || continue
  checked=$((checked + 1))
  missing="$(git cherry "$main" "$branch" | sed -n 's/^+ //p')"
  [ -n "$missing" ] || continue
  echo "check-accepted-landed.sh: $id is done but $branch holds commits $main lacks; land them on main or ask the operator whether they belong there:" >&2
  for c in $missing; do
    echo "  $(git log -1 --format='%h %s' "$c")" >&2
  done
  unlanded="$unlanded $id"
done
[ -z "$unlanded" ] || exit 1
echo "check-accepted-landed.sh: every done story's local branch has landed on $main ($checked checked)"
