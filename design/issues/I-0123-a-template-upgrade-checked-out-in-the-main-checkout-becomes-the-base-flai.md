---
id: I-0123
title: A template upgrade checked out in the main checkout becomes the base flai rebases stories onto, so a replace-all upgrade under review sends a story back with conflicts against template stubs
class: blocker
status: open
count: 1
cost: 15m
first_reported: 2026-12-19T19:13:41Z
last_reported: 2026-12-19T19:13:41Z
updated: 2026-12-19T19:13:41Z
---

# I-0123 A template upgrade checked out in the main checkout becomes the base flai rebases stories onto, so a replace-all upgrade under review sends a story back with conflicts against template stubs

## Description
A template upgrade checked out in the main checkout becomes the base flai rebases stories onto, so a replace-all upgrade under review sends a story back with conflicts against template stubs

## Instances

### 2026-12-19T19:13:41Z
Story: S-0137.
S-0137 entered review and flai serve's review job rebased story/S-0137 onto template-upgrade, the branch checked out in the main checkout, rather than main. Its commit 46dade80 "chore: upgrade template (replace-all, to be reviewed)" resets 20 project files that D-0012 keeps with --keep-all to the template's baselines (scripts/test.sh becomes a stub that runs no tests). The rebase stopped on scripts/README.md, then scripts/test.sh and docs/contributors/index.md, and S-0137 was sent back (TH-0286). Resolving either way is wrong inside an Elixir story, so the rebase was aborted and TH-0287 asks the operator.

## Remediation
