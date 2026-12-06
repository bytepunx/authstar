---
id: S-0082
type: story
nature: remediation
title: Portcullis's answers_502_when_the_upstream_is_unreachable reuses a freed port, so another test's listener can take it and the test gets 404
status: backlog
owner: bytepunx
created: 2026-12-05T20:09:32Z
updated: 2026-12-06T07:22:42Z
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
    at: 2026-12-05T20:09:32Z
finalized:
  by: bytepunx
  at: 2026-12-06T07:22:42Z
---
# S-0082 Portcullis's answers_502_when_the_upstream_is_unreachable reuses a freed port, so another test's listener can take it and the test gets 404

## Goal

This story remediates [I-0060](../../../design/issues/I-0060-portcullis-s-answers-502-when-the-upstream-is-unreachable-reuses-a-freed-port.md), "Portcullis's answers_502_when_the_upstream_is_unreachable reuses a freed port, so another test's listener can take it and the test gets 404". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0060 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0060 is closed with `flai issue close I-0060 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0060. time_lost_per_cycle 5m: 5m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-28T23:09:06Z, 6.9 days before this story; under one cycle counts as one).
