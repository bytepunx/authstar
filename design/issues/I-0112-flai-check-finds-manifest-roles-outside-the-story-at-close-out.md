---
id: I-0112
title: "flai check finds `manifest.roles` outside the story at close-out"
class: efficiency
status: closed
count: 7
first_reported: 2026-12-17T05:00:18Z
last_reported: 2026-12-17T13:20:02Z
updated: 2026-12-18T19:37:32Z
---

# I-0112 flai check finds `manifest.roles` outside the story at close-out

## Description
flai check finds `manifest.roles` outside the story at close-out

## Instances

### 2026-12-17T05:00:18Z
Story: S-0109.
flai check found outside the story:
`system-flow.yaml`: roles.assistant names no role a role file defines, so nothing reads it; give the role a file under workflows/roles in the design folder, or remove it

### 2026-12-17T08:38:30Z
Story: S-0111.
flai check found outside the story:
`system-flow.yaml`: roles.assistant names no role a role file defines, so nothing reads it; give the role a file under workflows/roles in the design folder, or remove it

### 2026-12-17T09:11:46Z
Story: S-0112.
flai check found outside the story:
`system-flow.yaml`: roles.assistant names no role a role file defines, so nothing reads it; give the role a file under workflows/roles in the design folder, or remove it

### 2026-12-17T09:53:35Z
Story: S-0119.
flai check found outside the story:
`system-flow.yaml`: roles.assistant names no role a role file defines, so nothing reads it; give the role a file under workflows/roles in the design folder, or remove it

### 2026-12-17T10:13:19Z
Story: S-0118.
flai check found outside the story:
`system-flow.yaml`: roles.assistant names no role a role file defines, so nothing reads it; give the role a file under workflows/roles in the design folder, or remove it

### 2026-12-17T11:21:28Z
Story: S-0122.
flai check found outside the story:
`system-flow.yaml`: roles.assistant names no role a role file defines, so nothing reads it; give the role a file under workflows/roles in the design folder, or remove it

### 2026-12-17T13:20:02Z
Story: S-0124.
flai check found outside the story:
`system-flow.yaml`: roles.assistant names no role a role file defines, so nothing reads it; give the role a file under workflows/roles in the design folder, or remove it

## Remediation

Story S-0140 remediates this issue, created from it at 2026-12-17T08:24:51Z.
Closed 2026-12-18T19:37:32Z: Fixed by S-0121, which applied system-flow template 1.1.86 over 1.1.24 (07417e9a) and so added design/workflows/roles/assistant.md: roles.assistant in system-flow.yaml now names a role a role file defines. Verified by S-0140 on 2026-12-18: unscoped flai check at 07417e9a^ reports manifest.roles on system-flow.yaml:204; at main's head (5473c6df) it reports none.
