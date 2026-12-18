---
id: S-0141
type: story
nature: improvement
title: Acceptance's rebase job does not settle two stories' sibling entries added at the end of a JSON object or a markdown section, so a story is sent back for an additive conflict
status: backlog
owner: bytepunx
created: 2026-12-18T17:23:28Z
updated: 2026-12-18T17:23:28Z
transitions: []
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
    at: 2026-12-18T17:23:28Z
---
# S-0141 Acceptance's rebase job does not settle two stories' sibling entries added at the end of a JSON object or a markdown section, so a story is sent back for an additive conflict

## Goal

This story remediates [I-0113](../../../design/issues/I-0113-acceptance-s-rebase-job-does-not-settle-two-stories-sibling-entries-added-at.md), "Acceptance's rebase job does not settle two stories' sibling entries added at the end of a JSON object or a markdown section, so a story is sent back for an additive conflict". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0113 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0113 is closed with `flai issue close I-0113 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0113. time_lost_per_cycle 15m: 15m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-18T00:29:44Z, 0.7 days before this story; under one cycle counts as one).
