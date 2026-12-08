---
id: S-0107
type: story
nature: remediation
title: kluster_teardown of a story sent back from review answers a stale checks job and never runs, so its agent cannot get a fresh namespace
status: backlog
owner: bytepunx
created: 2026-12-08T05:30:04Z
updated: 2026-12-08T05:30:04Z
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
    at: 2026-12-08T05:30:04Z
---
# S-0107 kluster_teardown of a story sent back from review answers a stale checks job and never runs, so its agent cannot get a fresh namespace

## Goal

This story remediates [I-0086](../../../design/issues/I-0086-kluster-teardown-of-a-story-sent-back-from-review-answers-a-stale-checks-job.md), "kluster_teardown of a story sent back from review answers a stale checks job and never runs, so its agent cannot get a fresh namespace". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0086 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0086 is closed with `flai issue close I-0086 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0086. time_lost_per_cycle 15m: 15m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-07T23:40:53Z, 0.2 days before this story; under one cycle counts as one).
