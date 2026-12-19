---
id: I-0119
title: A replace-all template upgrade, checked out in the main checkout as template-upgrade, replaces project-owned scripts and docs with template stubs, and acceptance rebases stories onto it
class: blocker
status: open
count: 1
cost: 20m
first_reported: 2026-12-19T07:30:51Z
last_reported: 2026-12-19T07:30:51Z
updated: 2026-12-19T07:30:51Z
---

# I-0119 A replace-all template upgrade, checked out in the main checkout as template-upgrade, replaces project-owned scripts and docs with template stubs, and acceptance rebases stories onto it

## Description
A replace-all template upgrade, checked out in the main checkout as template-upgrade, replaces project-owned scripts and docs with template stubs, and acceptance rebases stories onto it

## Instances

### 2026-12-19T07:30:51Z
Story: S-0114.
Commit 46dade80, "chore: upgrade template (replace-all, to be reviewed)", on branch template-upgrade, moves the template from 1.1.86 to 1.1.87. It also replaces project-owned files with the template's stubs: scripts/test.sh and scripts/integration.sh only echo "no tests configured yet". It strips docs/contributors/index.md, docs/operators/index.md, docs/users/index.md, scripts/README.md, design/system/overview.md, and design/adrs/README.md, and drops .gitattributes' merge-driver lines. The main checkout is left on template-upgrade, so flai stream sync and the acceptance's rebase job take it as the base. Accepting S-0114 rebased story/S-0114 onto it, stopped on scripts/test.sh and scripts/integration.sh, and sent S-0114 back (TH-0283); S-0120 was sent back the same minute. Settling either side is not the story agent's call: the template side deletes every test tier and S-0114's fix, and S-0114's side reverts part of the upgrade. D-0012 says template upgrades run with --keep-all, which never overwrites the project's edits.

## Remediation
