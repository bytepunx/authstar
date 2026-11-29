---
id: S-0047
type: story
nature: remediation
title: A flai serve self-upgrade restarts it mid-checks, and the cancelled run sends a passing story back from review as failed
status: cancelled
owner: bytepunx
created: 2026-11-27T23:23:54Z
updated: 2026-11-29T08:09:27Z
transitions:
  - to: cancelled
    at: 2026-11-29T08:09:27Z
    by: alex
tags: []
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
draft: true
cost_of_delay:
  inputs:
    time_lost_per_cycle: 12m
    by: flai
    at: 2026-11-27T23:23:54Z
---
# S-0047 A flai serve self-upgrade restarts it mid-checks, and the cancelled run sends a passing story back from review as failed

## Goal

This story remediates [I-0045](../../../design/issues/I-0045-a-flai-serve-self-upgrade-restarts-it-mid-checks-and-the-cancelled-run-sends-a.md), "A flai serve self-upgrade restarts it mid-checks, and the cancelled run sends a passing story back from review as failed". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0045 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0045 is closed with `flai issue close I-0045 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0045. time_lost_per_cycle 12m: 15m per occurrence × 1 occurrence ÷ 1.3 cycles of 168h (first reported 2026-11-18T13:22:52Z, 9.4 days before this story).
- 2026-11-29T08:09:27Z: moved to cancelled: Transferred to the system-flow project at the operator's request on 2026-11-29: the defect is flai's. It is system-flow's I-0431 and draft story S-0862. It is the same defect as I-0047.
