---
id: S-0079
type: story
nature: remediation
title: flai kluster deploy reads kluster.components from main's manifest, so a story that adds a component cannot build or load it before acceptance
status: backlog
owner: bytepunx
created: 2026-12-05T19:35:55Z
updated: 2026-12-06T07:23:27Z
transitions: []
tags: []
touches: [design/issues/I-0072-flai-kluster-deploy-reads-kluster-components-from-main-s-manifest-so-a-story.md, design/issues/summary.md]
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
      seconds: 676
      estimated: true
      models:
        - model: claude-haiku-5-5
          input: 2
          output: 8
          cache_read: 99791
          cache_write: 4094
          cost: 0.006
        - model: claude-opus-5-5
          input: 188
          output: 11448
          cache_read: 9292712
          cache_write: 142045
          cost: 3.732
    - kind: orchestrator
      seconds: 38
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 24
          output: 164
          cache_read: 724132
          cache_write: 85467
          cost: 0.8656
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

### Planning

The plan waits on the operator's choice on TH-0146: (A) fix it in flai and write the interim rule in authstar's docs, or (B) make `scripts/kluster-deploy.sh` build and load the components main's manifest lacks. The tasks, the rest of the touches, and the forecast follow that choice.

Touches so far, needed by either choice:

- `design/issues/I-0072-flai-kluster-deploy-reads-kluster-components-from-main-s-manifest-so-a-story.md`: declared by the goal and criterion 2, which close I-0072.
- `design/issues/summary.md`: layout; `flai issue close` keeps the summary current.

Cost of delay: 75 USD a week stands, as `flai cod` works it out from the operator's input of 30m lost per 168h cycle at 150 USD an hour.

Forecast: not written yet. `flai forecast` gives 5m, from size 2 with no touches, which is too low for either choice; it is set once TH-0146 is answered.
