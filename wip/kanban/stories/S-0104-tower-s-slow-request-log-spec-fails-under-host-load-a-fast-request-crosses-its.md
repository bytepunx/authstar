---
id: S-0104
type: story
nature: remediation
title: "tower's slow-request-log spec fails under host load: a /fast request crosses its threshold and is logged as slow, as keep's did before S-0086"
status: backlog
owner: bytepunx
created: 2026-12-07T22:30:07Z
updated: 2026-12-07T22:30:07Z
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
    time_lost_per_cycle: 5m
    by: flai
    at: 2026-12-07T22:30:07Z
---
# S-0104 tower's slow-request-log spec fails under host load: a /fast request crosses its threshold and is logged as slow, as keep's did before S-0086

## Goal

This story remediates [I-0081](../../../design/issues/I-0081-tower-s-slow-request-log-spec-fails-under-host-load-a-fast-request-crosses-its.md), "tower's slow-request-log spec fails under host load: a /fast request crosses its threshold and is logged as slow, as keep's did before S-0086". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0081 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0081 is closed with `flai issue close I-0081 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0081. time_lost_per_cycle 5m: 5m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-07T21:47:55Z, 0 days before this story; under one cycle counts as one).
