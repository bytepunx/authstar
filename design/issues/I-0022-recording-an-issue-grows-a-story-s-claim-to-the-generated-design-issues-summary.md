---
id: I-0022
title: Recording an issue grows a story's claim to the generated design/issues/summary.md, so every open story's agent is woken to agree who changes it first
class: efficiency
status: closed
count: 1
cost: 10m
first_reported: 2026-11-10T05:25:13Z
last_reported: 2026-11-10T05:25:13Z
updated: 2026-11-29T08:09:27Z
---

# I-0022 Recording an issue grows a story's claim to the generated design/issues/summary.md, so every open story's agent is woken to agree who changes it first

## Description
Recording an issue grows a story's claim to the generated design/issues/summary.md, so every open story's agent is woken to agree who changes it first

## Instances

### 2026-11-10T05:25:13Z
Story: S-0007.
S-0007 bumped I-0010 with `issue_bump --commit`, which added `design/issues/summary.md` and the I-0010 file to its touches. After that, every other open story that recorded or bumped an issue (S-0006, S-0008, S-0013, S-0005, S-0010) grew its claim onto the same generated file. flai then opened or extended a conversation asking which story changes it first, and woke each agent to answer. S-0007's agent was restarted about five times for this alone (MS-0009, MS-0012, MS-0014, MS-0021, MS-0024). Each time the answer was the same: summary.md is regenerated from the issue files at any rebase, so the order doesn't matter. Two fixes would remove the churn: treat generated files like summary.md as shared paths that no claim counts, or have flai settle these overlaps without asking.

## Remediation

Story S-0051 remediates this issue, created from it at 2026-11-27T23:56:27Z.
Closed 2026-11-29T08:09:27Z: Transferred to the system-flow project on 2026-11-29 as its I-0432, with draft story S-0863, carrying this issue's instances. The defect is in flai, so it is fixed there, not here. Until then, flai shared add design/issues stops the overlap in this project.
