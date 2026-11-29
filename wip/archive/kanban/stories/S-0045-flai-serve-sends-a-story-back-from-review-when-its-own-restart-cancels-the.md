---
id: S-0045
type: story
nature: remediation
title: flai serve sends a story back from review when its own restart cancels the story's kluster checks
status: cancelled
owner: bytepunx
created: 2026-11-21T17:43:52Z
updated: 2026-11-29T08:09:26Z
transitions:
  - to: cancelled
    at: 2026-11-29T08:09:26Z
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
    time_lost_per_cycle: 15m
    by: flai
    at: 2026-11-21T17:43:52Z
---
# S-0045 flai serve sends a story back from review when its own restart cancels the story's kluster checks

## Goal

This story remediates [I-0047](../../../design/issues/I-0047-flai-serve-sends-a-story-back-from-review-when-its-own-restart-cancels-the.md), "flai serve sends a story back from review when its own restart cancels the story's kluster checks". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0047 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0047 is closed with `flai issue close I-0047 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0047. time_lost_per_cycle 15m: 15m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-21T17:37:11Z, 0 days before this story; under one cycle counts as one).
- 2026-11-29T08:09:26Z: moved to cancelled: Transferred to the system-flow project at the operator's request on 2026-11-29: the defect is flai's. It is system-flow's I-0431 and draft story S-0862.
