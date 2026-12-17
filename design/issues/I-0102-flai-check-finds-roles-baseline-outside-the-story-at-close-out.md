---
id: I-0102
title: "flai check finds `roles.baseline` outside the story at close-out"
class: efficiency
status: closed
count: 18
first_reported: 2026-12-15T23:19:26Z
last_reported: 2026-12-17T13:20:02Z
updated: 2026-12-17T13:20:02Z
---

# I-0102 flai check finds `roles.baseline` outside the story at close-out

## Description
flai check finds `roles.baseline` outside the story at close-out

## Instances

### 2026-12-15T23:19:26Z
Story: S-0116.
flai check found outside the story:
`design/workflows/roles/assistant.md`: design/workflows/roles/assistant.md is missing: flai runs the assistant from the baseline it carries; run flai upgrade to add the file from the template

### 2026-12-15T23:28:20Z
Story: S-0099.
flai check found outside the story:
`design/workflows/roles/assistant.md`: design/workflows/roles/assistant.md is missing: flai runs the assistant from the baseline it carries; run flai upgrade to add the file from the template

### 2026-12-16T00:15:51Z
Story: S-0117.
flai check found outside the story:
`design/workflows/roles/assistant.md`: design/workflows/roles/assistant.md is missing: flai runs the assistant from the baseline it carries; run flai upgrade to add the file from the template

### 2026-12-16T01:50:32Z
Story: S-0100.
flai check found outside the story:
`design/workflows/roles/assistant.md`: design/workflows/roles/assistant.md is missing: flai runs the assistant from the baseline it carries; run flai upgrade to add the file from the template

### 2026-12-16T02:01:53Z
Story: S-0103.
flai check found outside the story:
`design/workflows/roles/assistant.md`: design/workflows/roles/assistant.md is missing: flai runs the assistant from the baseline it carries; run flai upgrade to add the file from the template

### 2026-12-16T02:47:55Z
Story: S-0104.
flai check found outside the story:
`design/workflows/roles/assistant.md`: design/workflows/roles/assistant.md is missing: flai runs the assistant from the baseline it carries; run flai upgrade to add the file from the template

### 2026-12-16T02:51:33Z
Story: S-0102.
flai check found outside the story:
`design/workflows/roles/assistant.md`: design/workflows/roles/assistant.md is missing: flai runs the assistant from the baseline it carries; run flai upgrade to add the file from the template

### 2026-12-16T03:06:01Z
Story: S-0105.
flai check found outside the story:
`design/workflows/roles/assistant.md`: design/workflows/roles/assistant.md is missing: flai runs the assistant from the baseline it carries; run flai upgrade to add the file from the template

### 2026-12-16T05:26:53Z
Story: S-0108.
flai check found outside the story:
`design/workflows/roles/assistant.md`: design/workflows/roles/assistant.md is missing: flai runs the assistant from the baseline it carries; run flai upgrade to add the file from the template

### 2026-12-16T06:16:27Z
Story: S-0115.
flai check found outside the story:
`design/workflows/roles/assistant.md`: design/workflows/roles/assistant.md is missing: flai runs the assistant from the baseline it carries; run flai upgrade to add the file from the template

### 2026-12-16T07:07:58Z
Story: S-0127.
flai check found outside the story:
`design/workflows/roles/assistant.md`: design/workflows/roles/assistant.md is missing: flai runs the assistant from the baseline it carries; run flai upgrade to add the file from the template

### 2026-12-16T09:28:44Z
Story: S-0130.
flai check found outside the story:
`design/workflows/roles/assistant.md`: design/workflows/roles/assistant.md is missing: flai runs the assistant from the baseline it carries; run flai upgrade to add the file from the template

### 2026-12-17T04:13:35Z
Story: S-0109.
flai check found outside the story:
`design/workflows/roles/assistant.md`: design/workflows/roles/assistant.md is missing: flai runs the assistant from the baseline it carries; run flai upgrade to add the file from the template

### 2026-12-17T08:38:30Z
Story: S-0111.
flai check found outside the story:
`design/workflows/roles/assistant.md`: design/workflows/roles/assistant.md is missing: flai runs the assistant from the baseline it carries; run flai upgrade to add the file from the template

### 2026-12-17T09:11:46Z
Story: S-0112.
flai check found outside the story:
`design/workflows/roles/assistant.md`: design/workflows/roles/assistant.md is missing: flai runs the assistant from the baseline it carries; run flai upgrade to add the file from the template

### 2026-12-17T09:53:35Z
Story: S-0119.
flai check found outside the story:
`design/workflows/roles/assistant.md`: design/workflows/roles/assistant.md is missing: flai runs the assistant from the baseline it carries; run flai upgrade to add the file from the template

### 2026-12-17T10:13:19Z
Story: S-0118.
flai check found outside the story:
`design/workflows/roles/assistant.md`: design/workflows/roles/assistant.md is missing: flai runs the assistant from the baseline it carries; run flai upgrade to add the file from the template

### 2026-12-17T11:21:28Z
Story: S-0122.
flai check found outside the story:
`design/workflows/roles/assistant.md`: design/workflows/roles/assistant.md is missing: flai runs the assistant from the baseline it carries; run flai upgrade to add the file from the template

### 2026-12-17T13:20:02Z
Story: S-0124.
flai check found outside the story:
`design/workflows/roles/assistant.md`: design/workflows/roles/assistant.md is missing: flai runs the assistant from the baseline it carries; run flai upgrade to add the file from the template

## Remediation

Story S-0121 remediates this issue, created from it at 2026-12-15T23:58:26Z.
Closed 2026-12-17T12:56:53Z: Fixed by S-0121: flai upgrade --keep-all took the system-flow template from 1.1.24 to 1.1.86, which ships design/workflows/roles/assistant.md, so flai reads the assistant role from the file and flai check no longer warns roles.baseline.
