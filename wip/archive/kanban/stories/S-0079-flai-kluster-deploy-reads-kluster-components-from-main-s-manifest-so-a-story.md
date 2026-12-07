---
id: S-0079
type: story
nature: remediation
title: flai kluster deploy reads kluster.components from main's manifest, so a story that adds a component cannot build or load it before acceptance
status: done
owner: bytepunx
created: 2026-12-05T19:35:55Z
updated: 2026-12-07T22:43:31Z
transitions:
  - to: ready
    at: 2026-12-07T01:32:40Z
    by: alex
  - to: in-progress
    at: 2026-12-07T22:28:22Z
    by: agent-S-0079
  - to: review
    at: 2026-12-07T22:40:28Z
    by: agent-S-0079
  - to: done
    at: 2026-12-07T22:43:31Z
    by: bytepunx
tags: [kluster]
topics: [kluster, issues]
touches: [design/issues/I-0072-flai-kluster-deploy-reads-kluster-components-from-main-s-manifest-so-a-story.md, design/issues/summary.md, scripts/kluster-deploy.sh, scripts/kluster-deploy.test.sh, scripts/README.md, integration/README.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 733
  priced_by: harness
  turns:
    - day: 2026-12-07
      ceremony: 2
      work: 51
  models:
    - model: claude-opus-5-5
      input: 140
      output: 20033
      cache_read: 9378131
      cache_write: 185502
      cost: 3.6719
  strategic:
    - kind: planner
      seconds: 981
      estimated: true
      models:
        - model: claude-haiku-5-5
          input: 2
          output: 8
          cache_read: 99791
          cache_write: 4094
          cost: 0.006
        - model: claude-opus-5-5
          input: 318
          output: 28014
          cache_read: 14803445
          cache_write: 348529
          cost: 6.786
    - kind: orchestrator
      seconds: 153
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 80
          output: 484
          cache_read: 2809020
          cache_write: 307278
          cost: 3.3365
cost_of_delay:
  inputs:
    time_lost_per_cycle: 30m
    by: flai
    at: 2026-12-05T19:35:55Z
  value: 75
  by: planner-S-0079
  at: 2026-12-05T19:38:03Z
forecast:
  duration: 1h
  delivery: 2026-12-08T12:33:00Z
  basis: "Its own forecast of 1h; 1st in the pull order with an in-progress limit of 2, behind S-0090 and S-0092."
  by: flai
  at: 2026-12-07T22:15:29Z
finalized:
  by: alex
  at: 2026-12-07T01:32:39Z
---
# S-0079 flai kluster deploy reads kluster.components from main's manifest, so a story that adds a component cannot build or load it before acceptance

## Goal

This story remediates [I-0072](../../../design/issues/I-0072-flai-kluster-deploy-reads-kluster-components-from-main-s-manifest-so-a-story.md), "flai kluster deploy reads kluster.components from main's manifest, so a story that adds a component cannot build or load it before acceptance". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The defect I-0072 describes is recorded as an issue in the system-flow project, and until an installed flai fixes it, a deploy of a story that adds a kluster component main lacks stops early saying why, with a test that reproduces it (operator, TH-0168)
- [x] I-0072 is closed as transferred with `flai issue close I-0072 --reason`, naming system-flow's issue and the early stop

## Tasks
- T-0412 Stop a kluster deploy early when the branch's kluster.components names a component main's manifest lacks
- T-0413 Transfer I-0072 to system-flow and close it as transferred, as D-0107 records

## Notes

Cost of delay inputs set by flai from I-0072. time_lost_per_cycle 30m: 30m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-03T22:32:31Z, 1.9 days before this story; under one cycle counts as one).

### Planning

Planned for option (A) on TH-0146: the fix is flai's, in system-flow. The operator has not answered TH-0146, but D-0107 records their rule that a defect in flai is fixed in system-flow, its issue here closed as transferred; D-0130 records the interim rule, a new component lands on main first, and that TH-0136 declined an authstar copy of flai's image load (option B). TH-0146 still asks two things: whether the story's agent may write to system-flow, and how criterion 1 is met while the fix waits on a flai release.

Tasks, in two layers:

1. T-0412: `scripts/kluster-deploy.sh` stops before any cluster command when the branch's `kluster.components` names a component the main checkout's manifest lacks, naming the rule; a dry-run case in `scripts/kluster-deploy.test.sh` reproduces I-0072; the two READMEs say so.
2. T-0413, after T-0412: transfer I-0072 to system-flow and close it, naming T-0412's stop.

Touches:

- `design/issues/I-0072-flai-kluster-deploy-reads-kluster-components-from-main-s-manifest-so-a-story.md`: declared; the goal and criterion 2 close I-0072 (T-0413).
- `design/issues/summary.md`: declared; `flai issue close` regenerates it (T-0413).
- `scripts/kluster-deploy.sh`, `scripts/kluster-deploy.test.sh`: layout; the deploy script flai runs and its dry-run test (T-0412).
- `scripts/README.md`, `integration/README.md`: design; both describe `kluster-deploy.sh` and the build per component (T-0412).

`flai touches suggest` lists only other issue files that changed with the declared ones, none of which this story changes.

Cost of delay: 75 USD a week stands, as `flai cod` works it out from the operator's input of 30m lost per 168h cycle at 150 USD an hour.

Forecast: 1h, raised from `flai forecast`'s 10m (median 140 s per unit of size over 35 remediation stories, size 4). A script check with its test and two docs, as S-0089's T-0410, takes about 45m; the transfer about 15m. The wait for a flai release that carries the fix is not in it. Delivery is flai's 14:12Z moved by the added 50m.
