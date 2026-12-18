---
id: I-0109
title: flai accept fast-forwarded main to a story's branch and removed its worktree without finishing, then its rebase job ran in the removed worktree's folder, hit the main checkout's uncommitted wip, and sent the story back
class: defect
status: open
count: 4
cost: 13m
first_reported: 2026-12-16T05:46:25Z
last_reported: 2026-12-18T21:01:20Z
updated: 2026-12-18T21:01:20Z
---

# I-0109 flai accept fast-forwarded main to a story's branch and removed its worktree without finishing, then its rebase job ran in the removed worktree's folder, hit the main checkout's uncommitted wip, and sent the story back

## Description
flai accept fast-forwarded main to a story's branch and removed its worktree without finishing, then its rebase job ran in the removed worktree's folder, hit the main checkout's uncommitted wip, and sent the story back

## Instances

### 2026-12-16T05:46:25Z
Story: S-0108.
S-0108's acceptance: main's reflog shows `merge story/S-0108: Fast-forward` to 09d96d03 (main@{1}), with no `accept and archive` commit after it. The worktree .flai-cache/worktrees/S-0108 was removed from git's worktree list, leaving a folder that held only flai's .flai-cache/component-props cache. flai serve's rebase-and-resolve job S-0108-20261216T054507Z then ran `flai stream sync S-0108` there. With no .git file, git resolved the main checkout, so the sync refused on main's 27 uncommitted wip/ and design/digest/ paths ("its worktree .flai-cache/worktrees/S-0108 has uncommitted changes"). flai then committed `chore: [S-0108] send back to its agent` on main and opened TH-0252. So S-0108's code is on main, but S-0108 is in progress again. Fix: rm -rf the leftover folder, as flai stream open asks, then flai stream open S-0108 and flai stream sync S-0108, which fast-forwarded the branch to main.

### 2026-12-18T00:29:35Z
Story: S-0131.
S-0131's acceptance fast-forwarded main to story/S-0131 (main@{1}: merge story/S-0131: Fast-forward, at 97f5bba4) and removed the worktree's git admin folder .git/worktrees/S-0131, leaving the folder .flai-cache/worktrees/S-0131 behind, but wrote no '[S-0131] accept and archive' commit. flai serve then redeployed S-0131 in review at 97f5bba4, ran git show in the dead worktree (fatal: not a git repository), failed before its first step, and sent S-0131 back on TH-0274. Its deploy at the earlier head dd96f269 had passed. The agent moved the dead folder to .flai-cache/worktrees-broken/S-0131-20261218T0029Z, ran git worktree prune, and reopened the worktree with flai stream open S-0131; the branch is unchanged.

### 2026-12-18T20:30:38Z
Story: S-0141.
S-0141's acceptance fast-forwarded main to story/S-0141 (aa1211c7) and removed its worktree, leaving .flai-cache/worktrees/S-0141 holding only .flai-cache/component-props. flai serve's rebase-and-resolve job S-0141-20261218T202928Z then ran flai stream sync S-0141 there, git resolved the main checkout, and the sync refused on main's 16 uncommitted wip/ and design/digest/ paths; flai committed 'chore: [S-0141] send back to its agent' on main and opened TH-0280. The agent moved the folder to .flai-cache/worktrees-broken/, ran git worktree prune, flai stream open S-0141, and flai stream sync S-0141, which fast-forwarded the branch to main.

### 2026-12-18T21:01:20Z
Story: S-0141.
S-0141's second acceptance hit it again at 20:59:57Z: main fast-forwarded to story/S-0141 (3649c538), then flai accept stopped with 'git worktree remove .flai-cache/worktrees/S-0141: exit status 255, error: failed to delete ... Directory not empty' (flai serve's serve.log, accept.run). The first acceptance, at 20:29:13Z, failed the same way. Each time the folder left behind held only .flai-cache/component-props/{steward,web} and component-props-kept/web, so something wrote flai's component-props cache into the worktree while git removed it. Both times steward's and web's node_modules were installed there, which lets the components.examples check compute props. The rebase-and-resolve job then ran in the dead folder and sent the story back (TH-0281). Settled as before: folder moved to .flai-cache/worktrees-broken/, git worktree prune, flai stream open, flai stream sync; node_modules not installed this time.

## Remediation

Story S-0129 remediates this issue, created from it at 2026-12-16T05:57:48Z.
