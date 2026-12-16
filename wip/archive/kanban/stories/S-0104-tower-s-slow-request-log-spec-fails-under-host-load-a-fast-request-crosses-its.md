---
id: S-0104
type: story
nature: remediation
title: "tower's slow-request-log spec fails under host load: a /fast request crosses its threshold and is logged as slow, as keep's did before S-0086"
status: done
owner: bytepunx
created: 2026-12-07T22:30:07Z
updated: 2026-12-16T02:57:39Z
transitions:
  - to: ready
    at: 2026-12-16T02:38:58Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-16T02:42:04Z
    by: agent-S-0104
  - to: review
    at: 2026-12-16T02:48:08Z
    by: agent-S-0104
  - to: done
    at: 2026-12-16T02:57:39Z
    by: bytepunx
tags: [tower, tests]
topics: [testing]
touches: [design/issues/I-0081-tower-s-slow-request-log-spec-fails-under-host-load-a-fast-request-crosses-its.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 375
  priced_by: harness
  turns:
    - day: 2026-12-16
      ceremony: 1
      work: 22
  models:
    - model: claude-opus-5-5
      input: 54
      output: 6206
      cache_read: 2468177
      cache_write: 117231
      cost: 1.5558
  strategic:
    - kind: planner
      seconds: 105
      estimated: true
      models:
        - model: claude-haiku-5-5
          input: 18
          output: 53
          cache_read: 340003
          cache_write: 78159
          cost: 0.0226
        - model: claude-opus-5-5
          input: 236
          output: 10270
          cache_read: 8109137
          cache_write: 616340
          cost: 4.0374
    - kind: orchestrator
      seconds: 173
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 54
          output: 341
          cache_read: 2184823
          cache_write: 202834
          cost: 2.5634
cost_of_delay:
  inputs:
    time_lost_per_cycle: 5m
    by: flai
    at: 2026-12-07T22:30:07Z
  value: 12.5
  by: planner-S-0104
  at: 2026-12-09T00:15:48Z
forecast:
  duration: 20m
  delivery: 2026-12-16T06:27:00Z
  basis: "Its own forecast of 20m; 2nd in the pull order with an in-progress limit of 2, behind S-0117 and S-0102."
  by: flai
  at: 2026-12-16T02:23:17Z
finalized:
  by: bytepunx
  at: 2026-12-09T05:17:40Z
---
# S-0104 tower's slow-request-log spec fails under host load: a /fast request crosses its threshold and is logged as slow, as keep's did before S-0086

## Goal

This story remediates [I-0081](../../../design/issues/I-0081-tower-s-slow-request-log-spec-fails-under-host-load-a-fast-request-crosses-its.md), "tower's slow-request-log spec fails under host load: a /fast request crosses its threshold and is logged as slow, as keep's did before S-0086". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0081 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0081 is closed with `flai issue close I-0081 --reason` saying what fixed it

## Tasks
- T-0436 Confirm under host load that tower's slow-request-log spec no longer logs a /fast request as slow
- T-0437 Close I-0081 naming S-0097's fake-clock fix and the runs under load that confirm it

## Notes

Cost of delay inputs set by flai from I-0081. time_lost_per_cycle 5m: 5m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-07T21:47:55Z, 0 days before this story; under one cycle counts as one).

### Planning

Proposed solution, from I-0081's instance and D-0149: the fix is already on main. S-0097 (accepted 2026-12-08) moved `tower/spec/behavior/slow-request-log.spec.ts` onto vitest fake timers for `setTimeout`, `clearTimeout`, and `Date`, in commit 93784043 (2026-12-07T23:11:31Z). It added a real-clock `/loaded` case that reproduces I-0081's cause and a fake-clock `/loaded` case that shows the fix. I-0081's only instance, S-0090's close-out at b82defc (2026-12-07T21:47:55Z), ran before that commit, and no instance has been recorded since. So this story confirms the fix holds under host load and closes I-0081. It changes the spec only if a case still fails under load.

Touches:

- `tower/spec/behavior/slow-request-log.spec.ts`: design. I-0081 and D-0149 name it, and `flai touches suggest` from it finds no file changed with it often enough (2 of 1083 commits). It is changed only if T1 finds a case that still fails under load.
- `design/issues/I-0081-tower-s-slow-request-log-spec-fails-under-host-load-a-fast-request-crosses-its.md`: design. The second criterion closes it with `flai issue close`, which writes this file.
- `tower/src/lib/slow-request-log.ts` is left out: D-0149 records that neither keep's nor S-0097's fix needed a change there.

Figures:

- Forecast 20m, raised from flai's 6m. flai's figure is the median per size unit times size 2. This work is repeated runs of the tower spec under load, the close-out, and the issue close. S-0097, the fix itself, took 31m of agent work against its 15m forecast.
- Cost of delay value 12.50 USD a week, as `flai cod` answers: 5m lost per 168h cycle at 150 USD an hour. It stands: until I-0081 is closed, a story whose tower tier fails this way records an instance and reruns (D-0149).
- No `after`: S-0097, whose fix this story checks, is done and on main.
