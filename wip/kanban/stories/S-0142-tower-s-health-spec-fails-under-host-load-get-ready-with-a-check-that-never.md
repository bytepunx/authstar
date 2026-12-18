---
id: S-0142
type: story
nature: remediation
title: "tower's health spec fails under host load: GET /_ready with a check that never settles answers past its 1050 ms upper bound"
status: backlog
owner: bytepunx
created: 2026-12-18T17:23:29Z
updated: 2026-12-18T17:23:29Z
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
    at: 2026-12-18T17:23:29Z
---
# S-0142 tower's health spec fails under host load: GET /_ready with a check that never settles answers past its 1050 ms upper bound

## Goal

This story remediates [I-0114](../../../design/issues/I-0114-tower-s-health-spec-fails-under-host-load-get-ready-with-a-check-that-never.md), "tower's health spec fails under host load: GET /_ready with a check that never settles answers past its 1050 ms upper bound". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0114 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0114 is closed with `flai issue close I-0114 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0114. time_lost_per_cycle 10m: 10m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-18T00:35:01Z, 0.7 days before this story; under one cycle counts as one).
