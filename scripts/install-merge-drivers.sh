#!/usr/bin/env sh
# Configure the two merge drivers `.gitattributes` names, in this repository's own git config,
# which every worktree and flai's rebase jobs and trial merges on the host share (I-0113):
#   authstar-json     node scripts/merge-json.mjs: three-way JSON merge, for the release-please files
#   authstar-sibling  scripts/merge-sibling-additions.sh: keeps both sides of a conflict where each
#                     only added lines at one place, for the documents client stories add to
# Git runs a driver from the top of the working tree, so the relative paths name the scripts of
# the checkout being merged. A clone without this config merges those files as plain text.
# Idempotent: `make install` runs it through install.sh.
#
# Usage: scripts/install-merge-drivers.sh [git-dir]
#   With a git-dir, configures that repository instead, as scripts/merge-drivers.test.sh does.
set -eu
if [ "$#" -gt 0 ]; then
  set -- --git-dir="$1"
else
  cd "$(dirname "$0")/.."
fi
git "$@" config merge.authstar-json.name "three-way JSON merge that keeps both sides' sibling keys (scripts/merge-json.mjs)"
git "$@" config merge.authstar-json.driver "node scripts/merge-json.mjs %O %A %B %P"
git "$@" config merge.authstar-sibling.name "keeps both sides' lines added at one place (scripts/merge-sibling-additions.sh)"
git "$@" config merge.authstar-sibling.driver "sh scripts/merge-sibling-additions.sh %O %A %B %P"
echo "install-merge-drivers: merge.authstar-json and merge.authstar-sibling are set" >&2
