---
id: S-0128
type: story
nature: improvement
title: flai guard refuses a task sub-agent's sh run of a script under its own task that holds git commands, even read-only ones, so the sub-agent cannot run its own test
status: backlog
owner: bytepunx
created: 2026-12-16T05:57:47Z
updated: 2026-12-16T05:57:47Z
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
    at: 2026-12-16T05:57:47Z
---
# S-0128 flai guard refuses a task sub-agent's sh run of a script under its own task that holds git commands, even read-only ones, so the sub-agent cannot run its own test

## Goal

This story remediates [I-0108](../../../design/issues/I-0108-flai-guard-refuses-a-task-sub-agent-s-sh-run-of-a-script-under-its-own-task.md), "flai guard refuses a task sub-agent's sh run of a script under its own task that holds git commands, even read-only ones, so the sub-agent cannot run its own test". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0108 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0108 is closed with `flai issue close I-0108 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0108. time_lost_per_cycle 5m: 5m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-16T05:25:45Z, 0 days before this story; under one cycle counts as one).
