---
id: I-0128
title: "A story's rebase merge handed to the merger was left unsettled: the merger's run ended in 14 seconds with every block still open"
class: efficiency
status: open
count: 1
cost: 10m
first_reported: 2026-12-23T03:50:18Z
last_reported: 2026-12-23T03:50:18Z
updated: 2026-12-23T03:50:18Z
---

# I-0128 A story's rebase merge handed to the merger was left unsettled: the merger's run ended in 14 seconds with every block still open

## Description
A story's rebase merge handed to the merger was left unsettled: the merger's run ended in 14 seconds with every block still open

## Instances

### 2026-12-23T03:50:18Z
Story: S-0136.
S-0136's close-out stopped at flai stream sync over accepted S-0145, with docs/contributors/index.md and scripts/README.md held by the merger (ADR-0400), and the output said to leave the paths alone. flai serve started the merger at 03:47:41Z and it ended at 03:47:55Z "with its work done". flai upgrade status --story S-0136 still showed 3 blocks open and 0 merged. The merger's role file, design/workflows/roles/merger.md, speaks only of template upgrade sessions under .flai-cache/upgrade/worktree/, not of a story's worktree. S-0136's agent settled the three blocks itself: it kept main's lines, added Ruby's, and recorded each with flai upgrade resolve --story S-0136. Then flai stream sync finished the rebase.

## Remediation
