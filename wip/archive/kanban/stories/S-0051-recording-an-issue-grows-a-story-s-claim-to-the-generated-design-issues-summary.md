---
id: S-0051
type: story
nature: improvement
title: Recording an issue grows a story's claim to the generated design/issues/summary.md, so every open story's agent is woken to agree who changes it first
status: cancelled
owner: alex
created: 2026-11-27T23:56:27Z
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
    time_lost_per_cycle: 4m
    by: flai
    at: 2026-11-27T23:56:27Z
---
# S-0051 Recording an issue grows a story's claim to the generated design/issues/summary.md, so every open story's agent is woken to agree who changes it first

## Goal

This story remediates [I-0022](../../../design/issues/I-0022-recording-an-issue-grows-a-story-s-claim-to-the-generated-design-issues-summary.md), "Recording an issue grows a story's claim to the generated design/issues/summary.md, so every open story's agent is woken to agree who changes it first". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0022 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0022 is closed with `flai issue close I-0022 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0022. time_lost_per_cycle 4m: 10m per occurrence × 1 occurrence ÷ 2.5 cycles of 168h (first reported 2026-11-10T05:25:13Z, 17.8 days before this story).
- 2026-11-29T08:09:27Z: moved to cancelled: Transferred to the system-flow project at the operator's request on 2026-11-29: the defect is flai's. It is system-flow's I-0432 and draft story S-0863. Until then, flai shared add design/issues stops the overlap in this project.
