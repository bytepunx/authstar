---
id: S-0086
type: story
nature: remediation
title: "keep's slow-request-log spec fails under host load: a /fast request crosses its 50 ms threshold and is logged as slow"
status: done
owner: bytepunx
created: 2026-12-05T20:09:34Z
updated: 2026-12-07T01:39:57Z
transitions:
  - to: ready
    at: 2026-12-06T07:23:50Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-07T00:29:38Z
    by: agent-S-0086
  - to: review
    at: 2026-12-07T00:32:07Z
    by: agent-S-0086
  - to: in-progress
    at: 2026-12-07T00:59:05Z
    by: flai
  - to: review
    at: 2026-12-07T01:31:44Z
    by: agent-S-0086
  - to: done
    at: 2026-12-07T01:39:57Z
    by: alex
blocked:
  - from: 2026-12-07T01:00:42Z
    until: 2026-12-07T01:31:16Z
    reason: awaiting the operator on TH-0149
tags: [keep, tests]
topics: [testing]
touches: [keep/spec/behavior/slow-request-log.spec.ts, design/issues/I-0066-keep-s-slow-request-log-spec-fails-under-host-load-a-fast-request-crosses-its.md, design/issues/summary.md, design/issues/I-0079-keep-crashes-on-an-unhandled-pg-error-event-and-its-first-request-after-a.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 280
  priced_by: harness
  turns:
    - day: 2026-12-07
      ceremony: 3
      work: 53
  models:
    - model: claude-opus-5-5
      input: 126
      output: 20678
      cache_read: 8254856
      cache_write: 168395
      cost: 3.4122
  strategic:
    - kind: orchestrator
      seconds: 95
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 65
          output: 551
          cache_read: 2060647
          cache_write: 345554
          cost: 2.5753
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
  delivery: 2026-12-07T03:33:00Z
  basis: "Its own forecast of 15m; 1st in the pull order with an in-progress limit of 2, behind S-0083."
  by: flai
  at: 2026-12-07T00:29:33Z
finalized:
  by: bytepunx
  at: 2026-12-06T07:22:51Z
---
# S-0086 keep's slow-request-log spec fails under host load: a /fast request crosses its 50 ms threshold and is logged as slow

## Goal

This story remediates [I-0066](../../../design/issues/I-0066-keep-s-slow-request-log-spec-fails-under-host-load-a-fast-request-crosses-its.md), "keep's slow-request-log spec fails under host load: a /fast request crosses its 50 ms threshold and is logged as slow". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0066 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0066 is closed with `flai issue close I-0066 --reason` saying what fixed it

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
- 2026-12-07T00:59:05Z: moved to in-progress: flai serve's checks of S-0086 against its kluster namespace ended failed, at the check golden-path, at commit 53a9892505ef
