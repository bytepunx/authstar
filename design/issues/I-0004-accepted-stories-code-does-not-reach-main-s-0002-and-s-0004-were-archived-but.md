---
id: I-0004
title: "Accepted stories' code does not reach main: S-0002 and S-0004 were archived but their branches were never merged"
class: defect
status: closed
count: 2
cost: 20m
first_reported: 2026-11-06T17:53:19Z
last_reported: 2026-11-06T17:56:38Z
updated: 2026-12-16T05:25:29Z
---

# I-0004 Accepted stories' code does not reach main: S-0002 and S-0004 were archived but their branches were never merged

## Description
Accepted stories' code does not reach main: S-0002 and S-0004 were archived but their branches were never merged

## Instances

### 2026-11-06T17:53:19Z
Story: S-0003.
On 2026-11-06, main held only the acceptance commits for S-0002 (e34a1c3) and S-0004 (44f8497), which moved the work items. origin/story/S-0002, with the root Makefile targets and component test scripts, and origin/story/S-0004 were not merged. Because of this, S-0003's template upgrade replaced Makefile, scripts/README.md, and scripts/check.sh as unedited, and make test ran the template stub. S-0002's later merge will conflict on Makefile and scripts/README.md.

### 2026-11-06T17:56:38Z
Story: S-0008.
S-0008 met it twice, and recorded both as I-0008 (first numbered I-0003), now closed as a duplicate of this issue.
- No test ran: `flai test`, `make test`, and the close-out's test step run only the placeholder `scripts/test.sh`, so they pass without testing S-0008's keep and web code.
- ADR numbers collide: `flai adr new` sees main, worktrees, and local story branches, not origin/story/S-0004. It gave S-0008's ADR the number 0107, which S-0004's unmerged ADR already holds, and S-0008 renumbered it to 0110 by hand.
- Issue IDs collide the same way: S-0008's I-0003 (now I-0008) took the ID that origin/story/S-0002's own I-0003 holds.

## Remediation

Story S-0108 remediates this issue, created from it at 2026-12-08T05:38:50Z.
Closed 2026-12-16T05:25:29Z: Fixed by S-0108. The cause was an acceptance that moved the item without landing the branch: S-0002's acceptance e34a1c33 has one parent and holds none of story/S-0002's commits. 5263a886 and af55c04e merged story/S-0002 and story/S-0004 into main on 2026-11-06. flai accept now rebases the story's branch and fast-forwards main to it, as S-0006's 1a44ac70 and every acceptance since show. scripts/check-accepted-landed.sh, run by scripts/test.sh in the scripts tier and tested by scripts/check-accepted-landed.test.sh, which reproduces this instance, now fails when a done story's local branch holds a commit main lacks.
