---
id: S-0050
type: story
nature: improvement
title: Overlap messages fire for design/issues/summary.md, a generated file flai regenerates at every rebase
status: cancelled
owner: bytepunx
created: 2026-11-27T23:36:46Z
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
    time_lost_per_cycle: 8m
    by: flai
    at: 2026-11-27T23:36:46Z
---
# S-0050 Overlap messages fire for design/issues/summary.md, a generated file flai regenerates at every rebase

## Goal

This story remediates [I-0020](../../../design/issues/I-0020-overlap-messages-fire-for-design-issues-summary-md-a-generated-file-flai.md), "Overlap messages fire for design/issues/summary.md, a generated file flai regenerates at every rebase". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0020 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0020 is closed with `flai issue close I-0020 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0020. time_lost_per_cycle 8m: 5m per occurrence × 4 occurrences ÷ 2.6 cycles of 168h (first reported 2026-11-09T21:21:20Z, 18.1 days before this story).
- 2026-11-29T08:09:27Z: moved to cancelled: Transferred to the system-flow project at the operator's request on 2026-11-29: the defect is flai's. It is system-flow's I-0432 and draft story S-0863. Until then, flai shared add design/issues stops the overlap in this project.
