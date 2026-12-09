---
id: T-0447
type: task
nature: remediation
title: check-accepted-landed.sh fails when a done story's branch holds work main lacks, with a test reproducing I-0004
status: backlog
parent: S-0108
owner: bytepunx
created: 2026-12-09T00:17:37Z
updated: 2026-12-09T00:17:37Z
transitions: []
stream: S-0108
tags: [scripts]
touches: [scripts/check-accepted-landed.sh, scripts/check-accepted-landed.test.sh]
---
# T-0447 check-accepted-landed.sh fails when a done story's branch holds work main lacks, with a test reproducing I-0004

## Work

Write `scripts/check-accepted-landed.sh`, POSIX `sh` under `set -eu`, in the shape of `scripts/check-integration-tiers.sh`. It takes an optional main ref, `HEAD` by default. For each story whose item is `done`, under `wip/kanban/stories/` or `wip/archive/`, and that has a local branch `story/S-nnnn`, it fails when the branch holds a commit whose change main lacks. It names the story and those commits. Compare patches, as `git cherry` does, not hashes, so that a branch `flai accept` rebased before it fast-forwarded main passes.

It reads local branches only. A remote-tracking ref such as `origin/story/S-0006` is a stale pre-rebase push whose rebased commits are on main, and would fail. A cancelled story's branch is left out. With no story branch, as in CI's clone, it passes.

Write `scripts/check-accepted-landed.test.sh`, which builds throwaway repositories under a temporary directory and covers:

1. I-0004 as it stood: a commit moves S-0002's item to done and holds none of `story/S-0002`'s commits. The check fails naming S-0002.
2. The same branch merged into main: passes.
3. The branch rebased and main fast-forwarded to it, as `flai accept` lands one today: passes.
4. A stale branch whose commits reached main under other hashes: passes.
5. A cancelled story's unmerged branch: passes.
6. No story branch at all: passes.

The test runs nothing outside its temporary directory and removes it on exit.

## Done when

- `sh scripts/check-accepted-landed.test.sh` exits 0, with all six cases passing.
- Case 1 fails the check with a message naming S-0002 and the branch commit main lacks.
- Both scripts start with a comment saying what they check and why (I-0004).

## Notes
