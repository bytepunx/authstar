#!/usr/bin/env sh
# Git merge driver `authstar-sibling`: settles a conflict where both sides only added lines
# at one place, such as two stories each adding a section, a row, or a list item at the end
# of the same part of a document (I-0113). Any other conflict is left to a person.
#
# Usage, as git calls it (scripts/install-merge-drivers.sh configures it):
#   scripts/merge-sibling-additions.sh %O %A %B %P
#   %O the base, %A ours (the result is written here), %B theirs, %P the path in the tree.
#
# It merges with `git merge-file --diff3`. A clean merge is written to %A, exit 0. Otherwise
# each conflict hunk whose base part is empty, where neither side changed or removed a line,
# becomes ours' lines followed by theirs'. In a rebase ours is the branch rebased onto, so the
# main branch's addition comes first. When every hunk is of that kind the result is written to
# %A, exit 0. When any hunk has a base part, or the output cannot be read with certainty, %A
# gets `git merge-file`'s usual conflict markers, exit 1, and nothing is guessed.
set -eu

if [ "$#" -ne 4 ]; then
  echo "merge-sibling-additions: usage: $0 <base> <ours> <theirs> <path>; git calls it as a merge driver" >&2
  exit 2
fi
base=$1
ours=$2
theirs=$3
path=$4

tmp="$(mktemp -d "${TMPDIR:-/tmp}/merge-sibling.XXXXXX")"
trap 'rm -rf "$tmp"' EXIT INT TERM

# Falls back to git's own text merge: conflict markers in %A, exit 1.
conflict() {
  # It exits with the number of conflicts; above 127 it failed and %A is left as it is.
  # The style is set here so that a configured merge.conflictStyle does not add the base part.
  rc=0
  git -c merge.conflictStyle=merge merge-file -p -L ours -L base -L theirs "$ours" "$base" "$theirs" > "$tmp/plain" || rc=$?
  if [ "$rc" -le 127 ]; then
    cat "$tmp/plain" > "$ours"
  fi
  echo "merge-sibling-additions: $path: $1; left the conflict markers for a person" >&2
  exit 1
}

conflicts=0
git merge-file -p --diff3 -L ours -L base -L theirs "$ours" "$base" "$theirs" > "$tmp/diff3" || conflicts=$?
if [ "$conflicts" -eq 0 ]; then
  cat "$tmp/diff3" > "$ours"
  exit 0
fi
# git merge-file exits with the number of conflicts, at most 127; above that it failed.
if [ "$conflicts" -gt 127 ]; then
  conflict "git merge-file failed (exit $conflicts)"
fi

markdown=0
case "$path" in
  *.md) markdown=1 ;;
esac

# Reads the diff3 output. Only lines that are exactly the labelled markers count as markers;
# a marker-like line where none belongs, an unfinished hunk, or a hunk count other than
# git's makes the output ambiguous (exit 3). A hunk with a base part exits 1.
# In markdown, the join of ours' and theirs' lines keeps one blank line between two blocks
# when one of them is a heading, as the lint needs, and never two blank lines in a row:
# git places a shared blank line on either side of an addition, so each side's part may
# begin or end with it.
status=0
awk -v markdown="$markdown" -v want="$conflicts" '
  function blank(s) { return s ~ /^[ \t]*$/ }
  function marker(s) { return s ~ /^(<<<<<<<|\|\|\|\|\|\|\||=======|>>>>>>>)( |$)/ }
  function emit(   i, first) {
    for (i = 1; i <= no; i++) print o[i]
    first = 1
    if (markdown && no > 0 && nt > 0) {
      if (blank(o[no]) && blank(t[1])) first = 2
      else if (!blank(o[no]) && !blank(t[1]) && (o[no] ~ /^#/ || t[1] ~ /^#/)) print ""
    }
    for (i = first; i <= nt; i++) print t[i]
  }
  BEGIN { st = 0; hunks = 0; changed = 0; ambiguous = 0 }
  st == 0 {
    if ($0 == "<<<<<<< ours") { st = 1; no = 0; nt = 0; hunks++; next }
    if (marker($0) && $0 !~ /^=======$/) ambiguous = 1
    print
    next
  }
  st == 1 {
    if ($0 == "||||||| base") { st = 2; next }
    if (marker($0)) ambiguous = 1
    o[++no] = $0
    next
  }
  st == 2 {
    if ($0 == "=======") { st = 3; next }
    changed = 1
    next
  }
  st == 3 {
    if ($0 == ">>>>>>> theirs") { emit(); st = 0; next }
    if (marker($0)) ambiguous = 1
    t[++nt] = $0
    next
  }
  END {
    if (st != 0 || (want < 127 && hunks != want)) ambiguous = 1
    if (ambiguous) exit 3
    if (changed) exit 1
    exit 0
  }
' "$tmp/diff3" > "$tmp/merged" || status=$?

case "$status" in
  0)
    cat "$tmp/merged" > "$ours"
    exit 0
    ;;
  1) conflict "a side changed or removed a line both sides touched" ;;
  *) conflict "could not read git merge-file's conflict hunks with certainty" ;;
esac
