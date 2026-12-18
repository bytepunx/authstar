---
id: S-0143
type: story
nature: remediation
title: steward's stuck-erasure-requests e2e spec fails at its connect step under host load, in a close-out of a story that does not change steward
status: backlog
owner: bytepunx
created: 2026-12-18T17:23:30Z
updated: 2026-12-18T17:23:30Z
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
    time_lost_per_cycle: 10m
    by: flai
    at: 2026-12-18T17:23:30Z
---
# S-0143 steward's stuck-erasure-requests e2e spec fails at its connect step under host load, in a close-out of a story that does not change steward

## Goal

This story remediates [I-0115](../../../design/issues/I-0115-steward-s-stuck-erasure-requests-e2e-spec-fails-at-its-connect-step-under-host.md), "steward's stuck-erasure-requests e2e spec fails at its connect step under host load, in a close-out of a story that does not change steward". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0115 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0115 is closed with `flai issue close I-0115 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0115. time_lost_per_cycle 10m: 10m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-18T00:41:06Z, 0.7 days before this story; under one cycle counts as one).
