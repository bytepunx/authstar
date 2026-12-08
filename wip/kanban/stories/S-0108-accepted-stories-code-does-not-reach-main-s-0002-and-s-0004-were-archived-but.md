---
id: S-0108
type: story
nature: remediation
title: "Accepted stories' code does not reach main: S-0002 and S-0004 were archived but their branches were never merged"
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
    time_lost_per_cycle: 9m
    by: flai
    at: 2026-12-08T05:38:50Z
---
# S-0108 Accepted stories' code does not reach main: S-0002 and S-0004 were archived but their branches were never merged

## Goal

This story remediates [I-0004](../../../design/issues/I-0004-accepted-stories-code-does-not-reach-main-s-0002-and-s-0004-were-archived-but.md), "Accepted stories' code does not reach main: S-0002 and S-0004 were archived but their branches were never merged". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0004 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0004 is closed with `flai issue close I-0004 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0004. time_lost_per_cycle 9m: 20m per occurrence × 2 occurrences ÷ 4.5 cycles of 168h (first reported 2026-11-06T17:53:19Z, 31.5 days before this story).
