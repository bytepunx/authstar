---
id: I-0109
title: flai accept fast-forwarded main to a story's branch and removed its worktree without finishing, then its rebase job ran in the removed worktree's folder, hit the main checkout's uncommitted wip, and sent the story back
class: defect
status: open
count: 1
cost: 10m
first_reported: 2026-12-16T05:46:25Z
last_reported: 2026-12-16T05:46:25Z
updated: 2026-12-16T05:57:48Z
---

# I-0109 flai accept fast-forwarded main to a story's branch and removed its worktree without finishing, then its rebase job ran in the removed worktree's folder, hit the main checkout's uncommitted wip, and sent the story back

## Description
flai accept fast-forwarded main to a story's branch and removed its worktree without finishing, then its rebase job ran in the removed worktree's folder, hit the main checkout's uncommitted wip, and sent the story back

## Instances

### 2026-12-16T05:46:25Z
Story: S-0108.
S-0108's acceptance: main's reflog shows `merge story/S-0108: Fast-forward` to 09d96d03 (main@{1}), with no `accept and archive` commit after it. The worktree .flai-cache/worktrees/S-0108 was removed from git's worktree list, leaving a folder that held only flai's .flai-cache/component-props cache. flai serve's rebase-and-resolve job S-0108-20261216T054507Z then ran `flai stream sync S-0108` there. With no .git file, git resolved the main checkout, so the sync refused on main's 27 uncommitted wip/ and design/digest/ paths ("its worktree .flai-cache/worktrees/S-0108 has uncommitted changes"). flai then committed `chore: [S-0108] send back to its agent` on main and opened TH-0252. So S-0108's code is on main, but S-0108 is in progress again. Fix: rm -rf the leftover folder, as flai stream open asks, then flai stream open S-0108 and flai stream sync S-0108, which fast-forwarded the branch to main.

## Remediation

Story S-0129 remediates this issue, created from it at 2026-12-16T05:57:48Z.
