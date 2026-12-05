---
id: S-0079
type: story
nature: remediation
title: flai kluster deploy reads kluster.components from main's manifest, so a story that adds a component cannot build or load it before acceptance
status: backlog
owner: bytepunx
created: 2026-12-05T19:35:55Z
updated: 2026-12-05T19:38:03Z
transitions: []
tags: []
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: sum
  seconds: 0
  models: []
  strategic:
    - kind: planner
      seconds: 360
      estimated: true
      models:
        - model: claude-haiku-5-5
          input: 2
          output: 8
          cache_read: 99791
          cache_write: 4094
          cost: 0.006
        - model: claude-opus-5-5
          input: 91
          output: 7416
          cache_read: 4273564
          cache_write: 99588
          cost: 1.8379
    - kind: orchestrator
      seconds: 11
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 8
          output: 54
          cache_read: 258028
          cache_write: 32251
          cost: 0.3101
draft: true
cost_of_delay:
  inputs:
    time_lost_per_cycle: 30m
    by: flai
    at: 2026-12-05T19:35:55Z
  value: 75
  by: planner-S-0079
  at: 2026-12-05T19:38:03Z
---
# S-0079 flai kluster deploy reads kluster.components from main's manifest, so a story that adds a component cannot build or load it before acceptance

## Goal

This story remediates [I-0072](../../../design/issues/I-0072-flai-kluster-deploy-reads-kluster-components-from-main-s-manifest-so-a-story.md), "flai kluster deploy reads kluster.components from main's manifest, so a story that adds a component cannot build or load it before acceptance". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0072 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0072 is closed with `flai issue close I-0072 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0072. time_lost_per_cycle 30m: 30m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-03T22:32:31Z, 1.9 days before this story; under one cycle counts as one).
