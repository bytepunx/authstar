---
id: S-0103
type: story
nature: remediation
title: "Herald's boot-seed-pg-loss integration spec can fail when boot takes a third attempt: its sleep drops an event trigger already dropped"
status: backlog
owner: bytepunx
created: 2026-12-07T20:01:47Z
updated: 2026-12-07T20:02:08Z
transitions: []
tags: []
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
cost_of_delay:
  inputs:
    time_lost_per_cycle: 5m
    by: flai
    at: 2026-12-07T20:01:47Z
finalized:
  by: bytepunx
  at: 2026-12-07T20:02:08Z
---
# S-0103 Herald's boot-seed-pg-loss integration spec can fail when boot takes a third attempt: its sleep drops an event trigger already dropped

## Goal

This story remediates [I-0080](../../../design/issues/I-0080-herald-s-boot-seed-pg-loss-integration-spec-can-fail-when-boot-takes-a-third.md), "Herald's boot-seed-pg-loss integration spec can fail when boot takes a third attempt: its sleep drops an event trigger already dropped". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0080 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0080 is closed with `flai issue close I-0080 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0080. time_lost_per_cycle 5m: 5m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-07T01:57:54Z, 0.8 days before this story; under one cycle counts as one).
