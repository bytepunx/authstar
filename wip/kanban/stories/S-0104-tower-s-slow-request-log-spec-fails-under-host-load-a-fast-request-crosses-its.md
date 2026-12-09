---
id: S-0104
type: story
nature: remediation
title: "tower's slow-request-log spec fails under host load: a /fast request crosses its threshold and is logged as slow, as keep's did before S-0086"
status: backlog
owner: bytepunx
created: 2026-12-07T22:30:07Z
updated: 2026-12-09T00:16:04Z
transitions: []
tags: [tower, tests]
topics: [testing]
touches: [tower/spec/behavior/slow-request-log.spec.ts, design/issues/I-0081-tower-s-slow-request-log-spec-fails-under-host-load-a-fast-request-crosses-its.md]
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
      seconds: 25
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 16
          output: 102
          cache_read: 459809
          cache_write: 66772
          cost: 0.5631
draft: true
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
  delivery: 2026-12-09T03:01:00Z
  basis: "flai's 6m (153 s per size unit over 46 remediation stories, size 2) raised to 20m: the work is checking S-0097's fix under load with repeated runs and closing I-0081, and S-0097's own fix of this spec took 31m of agent work against a 15m forecast; delivery is flai's 02:47Z moved by the added 14m."
  by: planner-S-0104
  at: 2026-12-09T00:15:48Z
---
# S-0104 tower's slow-request-log spec fails under host load: a /fast request crosses its threshold and is logged as slow, as keep's did before S-0086

## Goal

This story remediates [I-0081](../../../design/issues/I-0081-tower-s-slow-request-log-spec-fails-under-host-load-a-fast-request-crosses-its.md), "tower's slow-request-log spec fails under host load: a /fast request crosses its threshold and is logged as slow, as keep's did before S-0086". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0081 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0081 is closed with `flai issue close I-0081 --reason` saying what fixed it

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
