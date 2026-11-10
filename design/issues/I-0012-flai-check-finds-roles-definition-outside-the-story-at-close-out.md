---
id: I-0012
title: "flai check finds `roles.definition` outside the story at close-out"
class: efficiency
status: open
count: 1
first_reported: 2026-11-09T07:01:12Z
last_reported: 2026-11-09T07:01:12Z
updated: 2026-11-09T07:01:12Z
---

# I-0012 flai check finds `roles.definition` outside the story at close-out

## Description
flai check finds `roles.definition` outside the story at close-out

## Instances

### 2026-11-09T07:01:12Z
Story: S-0008.
flai check found outside the story:
`design/workflows/roles/orchestrator.md`: definition.tools lists mcp__flai__verify, which the role's rules refuse: verify is neither a read every agent has nor in tools or a permission's tools; remove it, or grant it

## Remediation
