---
id: S-0080
type: story
nature: remediation
title: Two golden-path runs at once share fixed local ports, so one run's port-forwards reach the other's namespace and it fails with 403s
status: backlog
owner: bytepunx
created: 2026-12-05T19:35:56Z
updated: 2026-12-05T19:35:56Z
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
    time_lost_per_cycle: 45m
    by: flai
    at: 2026-12-05T19:35:56Z
---
# S-0080 Two golden-path runs at once share fixed local ports, so one run's port-forwards reach the other's namespace and it fails with 403s

## Goal

This story remediates [I-0075](../../../design/issues/I-0075-two-golden-path-runs-at-once-share-fixed-local-ports-so-one-run-s-port-forwards.md), "Two golden-path runs at once share fixed local ports, so one run's port-forwards reach the other's namespace and it fails with 403s". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0075 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0075 is closed with `flai issue close I-0075 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0075. time_lost_per_cycle 45m: 45m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-04T22:27:03Z, 0.9 days before this story; under one cycle counts as one).
