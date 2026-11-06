---
id: I-0003
title: S-0002 was accepted and archived but its CI and test-tier commits never reached main
class: defect
status: closed
count: 2
cost: 15m
first_reported: 2026-11-06T17:50:53Z
last_reported: 2026-11-06T17:51:52Z
updated: 2026-11-06T17:56:40Z
---

# I-0003 S-0002 was accepted and archived but its CI and test-tier commits never reached main

## Description
S-0002 was accepted and archived but its CI and test-tier commits never reached main

## Instances

### 2026-11-06T17:50:53Z
Story: S-0008.
S-0008's `flai test` runs passed in milliseconds and ran nothing. On main, `scripts/test.sh` is still the template placeholder ("no tests configured yet"), and `system-flow.yaml` declares no test tiers. S-0002's commit 1b28770 ("root CI runs every component's tests") gave test.sh, integration.sh, smoke.sh, install.sh and .github/workflows/ci.yml real bodies, but it exists only on story/S-0002 and origin/story/S-0002. Main holds only e34a1c3 "[S-0002] accept and archive". So no story branched from main since then can test its code through flai test or make test, and the close-out's test step passes vacuously. No component has node_modules installed either.

### 2026-11-06T17:51:52Z
Story: S-0008.
S-0004 is the same: it is accepted, but its ADRs 0107, 0108 and 0109 exist only on origin/story/S-0004, with no local branch. `flai adr new` takes the next number from main, worktrees and local story branches, so it gave S-0008's ADR the number 0107, which collides with S-0004's ADR. S-0008 renumbered its ADR to 0110 by hand. So the defect is not one missed merge: accepting a story archives it on main without merging its branch, and this happened at least for S-0002 and S-0004.

## Remediation
Closed 2026-11-06T17:56:40Z: Duplicate of I-0004, recorded on main by S-0003 at the same time; S-0008's instances were added to I-0004. The ID also collides with I-0003 on S-0002's unmerged branch.
