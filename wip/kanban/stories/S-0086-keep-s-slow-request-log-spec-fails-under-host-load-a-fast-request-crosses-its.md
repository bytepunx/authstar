---
id: S-0086
type: story
nature: remediation
title: "keep's slow-request-log spec fails under host load: a /fast request crosses its 50 ms threshold and is logged as slow"
status: backlog
owner: bytepunx
created: 2026-12-05T20:09:34Z
updated: 2026-12-05T20:09:34Z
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
    at: 2026-12-05T20:09:34Z
---
# S-0086 keep's slow-request-log spec fails under host load: a /fast request crosses its 50 ms threshold and is logged as slow

## Goal

This story remediates [I-0066](../../../design/issues/I-0066-keep-s-slow-request-log-spec-fails-under-host-load-a-fast-request-crosses-its.md), "keep's slow-request-log spec fails under host load: a /fast request crosses its 50 ms threshold and is logged as slow". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0066 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0066 is closed with `flai issue close I-0066 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0066. time_lost_per_cycle 5m: 5m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-02T17:34:35Z, 3.1 days before this story; under one cycle counts as one).
