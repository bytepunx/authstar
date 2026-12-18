---
id: I-0109
title: flai accept fast-forwarded main to a story's branch and removed its worktree without finishing, then its rebase job ran in the removed worktree's folder, hit the main checkout's uncommitted wip, and sent the story back
class: defect
status: open
count: 2
cost: 13m
first_reported: 2026-12-16T05:46:25Z
last_reported: 2026-12-18T00:29:35Z
updated: 2026-12-18T00:29:35Z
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

## Remediation

Story S-0129 remediates this issue, created from it at 2026-12-16T05:57:48Z.
