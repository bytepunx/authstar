---
id: I-0102
title: "flai check finds `roles.baseline` outside the story at close-out"
class: efficiency
status: open
count: 1
first_reported: 2026-12-15T23:28:20Z
last_reported: 2026-12-15T23:28:20Z
updated: 2026-12-15T23:58:26Z
---

# I-0102 flai check finds `roles.baseline` outside the story at close-out

## Description
flai check finds `roles.baseline` outside the story at close-out

## Instances

### 2026-12-15T23:28:20Z
Story: S-0099.
flai check found outside the story:
`design/workflows/roles/assistant.md`: design/workflows/roles/assistant.md is missing: flai runs the assistant from the baseline it carries; run flai upgrade to add the file from the template

## Remediation

Story S-0121 remediates this issue, created from it at 2026-12-15T23:58:26Z.
