---
id: S-0109
type: story
nature: remediation
title: haberdasher 2.0.0's hash queue never settles a caller's promise when its task rejects, so a failed consequent command hangs its caller with nothing logged
status: backlog
owner: bytepunx
created: 2026-12-08T05:38:50Z
updated: 2026-12-08T05:38:50Z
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
    time_lost_per_cycle: 23m
    by: flai
    at: 2026-12-08T05:38:50Z
---
# S-0109 haberdasher 2.0.0's hash queue never settles a caller's promise when its task rejects, so a failed consequent command hangs its caller with nothing logged

## Goal

This story remediates [I-0059](../../../design/issues/I-0059-haberdasher-2-0-0-s-hash-queue-never-settles-a-caller-s-promise-when-its-task.md), "haberdasher 2.0.0's hash queue never settles a caller's promise when its task rejects, so a failed consequent command hangs its caller with nothing logged". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0059 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0059 is closed with `flai issue close I-0059 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0059. time_lost_per_cycle 23m: 30m per occurrence × 1 occurrence ÷ 1.3 cycles of 168h (first reported 2026-11-28T22:53:36Z, 9.3 days before this story).
