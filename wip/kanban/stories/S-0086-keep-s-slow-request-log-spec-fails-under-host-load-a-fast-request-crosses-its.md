---
id: S-0086
type: story
nature: remediation
title: "keep's slow-request-log spec fails under host load: a /fast request crosses its 50 ms threshold and is logged as slow"
status: ready
owner: bytepunx
created: 2026-12-05T20:09:34Z
updated: 2026-12-06T07:23:50Z
transitions:
  - to: ready
    at: 2026-12-06T07:23:50Z
    by: bytepunx
tags: [keep, tests]
topics: [testing]
touches: [keep/spec/behavior/slow-request-log.spec.ts, design/issues/I-0066-keep-s-slow-request-log-spec-fails-under-host-load-a-fast-request-crosses-its.md, design/issues/summary.md]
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
    - kind: orchestrator
      seconds: 17
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 8
          output: 59
          cache_read: 223442
          cache_write: 45719
          cost: 0.2875
cost_of_delay:
  inputs:
    time_lost_per_cycle: 5m
    by: flai
    at: 2026-12-05T20:09:34Z
  value: 12.5
  by: planner-S-0086
  at: 2026-12-05T20:12:17Z
forecast:
  duration: 15m
  delivery: 2026-12-06T12:16:00Z
  basis: "Its own forecast of 15m; 7th in the pull order with an in-progress limit of 2, behind S-0076, S-0079, S-0081, S-0082, S-0083, S-0084 and S-0085."
  by: flai
  at: 2026-12-06T06:32:06Z
finalized:
  by: bytepunx
  at: 2026-12-06T07:22:51Z
---
# S-0086 keep's slow-request-log spec fails under host load: a /fast request crosses its 50 ms threshold and is logged as slow

## Goal

This story remediates [I-0066](../../../design/issues/I-0066-keep-s-slow-request-log-spec-fails-under-host-load-a-fast-request-crosses-its.md), "keep's slow-request-log spec fails under host load: a /fast request crosses its 50 ms threshold and is logged as slow". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0066 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0066 is closed with `flai issue close I-0066 --reason` saying what fixed it

## Tasks
- T-0357 keep's slow-request-log spec judges the fast case on a fake clock, so host load cannot make a /fast request slow
- T-0358 I-0066 is closed, naming the fake-clock spec that fixed it

## Notes

Cost of delay inputs set by flai from I-0066. time_lost_per_cycle 5m: 5m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-02T17:34:35Z, 3.1 days before this story; under one cycle counts as one).

### Planning

Proposed fix: the fast case of `keep/spec/behavior/slow-request-log.spec.ts` runs on vitest fake timers (`setTimeout`, `clearTimeout`, `Date`), so an in-process request's real duration under host load cannot cross the 50 ms threshold. A new case busy-waits past the threshold on the real clock and shows nothing is logged, which reproduces I-0066 deterministically. The fallback is the one I-0066 names: a threshold far above any in-process request for the fast case. `keep/src/lib/slow-request-log.ts` needs no change, since fake timers reach its `Date.now()` and `setTimeout`.

Touches:

- `keep/spec/behavior/slow-request-log.spec.ts`: design. I-0066's instance names it as the failing spec. `flai touches suggest` from it found no file it changes with often enough.
- `design/issues/I-0066-keep-s-slow-request-log-spec-fails-under-host-load-a-fast-request-crosses-its.md` and `design/issues/summary.md`: layout. `flai issue close` rewrites both for criterion 2.

The story declared no touches before this plan. It has no folder touch and no `after`.

Figures:

- Forecast 15m, delivery 2026-12-06T02:30:00Z: `flai forecast` stands. One spec file and an issue close fit its median for a remediation of size 5.
- Cost of delay 12.50 USD a week: `flai cod` from the operator's input, 5m lost per 168h cycle at 150 USD an hour. It stands.

Tasks: T-0357 (layer 1) fixes the spec. T-0358 (layer 2, after T-0357) closes I-0066, naming that fix's commit.
