---
id: S-0125
type: story
nature: remediation
title: keep's slow-request-log spec failed under host load again after S-0086's fix (I-0066)
status: ready
owner: bytepunx
created: 2026-12-16T01:50:54Z
updated: 2026-12-16T03:27:53Z
transitions:
  - to: ready
    at: 2026-12-16T03:27:53Z
    by: orchestrator
tags: [keep, tests]
topics: [testing]
touches: [keep/spec/behavior/slow-request-log.spec.ts, design/issues/I-0096-keep-s-slow-request-log-spec-failed-under-host-load-again-after-s-0086-s-fix-i.md, design/issues/summary.md]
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
      seconds: 167
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 96
          output: 16157
          cache_read: 6260679
          cache_write: 106016
          cost: 3.3107
    - kind: orchestrator
      seconds: 108
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 37
          output: 343
          cache_read: 1492886
          cache_write: 159314
          cost: 1.7661
cost_of_delay:
  inputs:
    time_lost_per_cycle: 2m
    by: flai
    at: 2026-12-16T01:50:54Z
  value: 5
  by: planner-S-0125
  at: 2026-12-16T03:25:34Z
forecast:
  duration: 20m
  delivery: 2026-12-16T11:09:00Z
  basis: "flai forecast's 8m (94 s per unit times size 5) raised to 20m for repeated runs of keep's spec to show the fix holds, as S-0104 needed; 16th in the pull order with an in-progress limit of 2."
  by: planner-S-0125
  at: 2026-12-16T03:25:34Z
finalized:
  by: orchestrator
  at: 2026-12-16T03:27:20Z
---
# S-0125 keep's slow-request-log spec failed under host load again after S-0086's fix (I-0066)

## Goal

This story remediates [I-0096](../../../design/issues/I-0096-keep-s-slow-request-log-spec-failed-under-host-load-again-after-s-0086-s-fix-i.md), "keep's slow-request-log spec failed under host load again after S-0086's fix (I-0066)". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0096 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0096 is closed with `flai issue close I-0096 --reason` saying what fixed it

## Tasks
- T-0513 keep's slow-request-log spec judges the held-open case on a fake clock, so the open line's elapsed time cannot fall under the threshold
- T-0514 I-0096 is closed, naming the fake-clock held-open case that fixed it

## Notes

Cost of delay inputs set by flai from I-0096. time_lost_per_cycle 2m: 2m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-09T00:19:31Z, 7.1 days before this story).

### Planning

Cause, from I-0096's instance and the code: the failing line, `keep/spec/behavior/slow-request-log.spec.ts:106`, is the held-open case's `elapsed_ms >= THRESHOLD_MS`. That case still runs on the real clock (D-0149). `keep/src/lib/slow-request-log.ts` starts a `setTimeout` for the threshold and stamps `started` with `Date.now()`. Node times a timer from the event loop's cached time, in whole milliseconds, taken when the loop iteration began. `started` is read later. So the timer can fire when `Date.now() - started` is a millisecond or more under the threshold, and more so on a loaded host, where an iteration runs longer. The line then carries 49 against 50. D-0149's note that the held-open case "cannot fail from load" no longer holds.

Proposed fix: the held-open case runs on vitest fake timers for `setTimeout`, `clearTimeout`, and `Date`, as the fast cases do since S-0086. One clock then drives both the timer and `elapsed_ms`, so the line carries exactly the time the test advanced. A new case fakes `setTimeout` and `clearTimeout` only, leaving `Date` real, and shows the open line's `elapsed_ms` under the threshold: it reproduces I-0096's cause without load. `keep/src/lib/slow-request-log.ts` is left unchanged: at keep's 2000 ms threshold a line a millisecond short misleads no reader, and clamping the figure would log a time nobody measured.

Touches:

- `keep/spec/behavior/slow-request-log.spec.ts`: design. I-0096's instance names it. `flai touches suggest` from it and `keep/src/lib/slow-request-log.ts` found no file changed with them often enough (2 of 1140 commits).
- `design/issues/I-0096-keep-s-slow-request-log-spec-failed-under-host-load-again-after-s-0086-s-fix-i.md` and `design/issues/summary.md`: layout. `flai issue close` rewrites both for criterion 2.
- `keep/src/lib/slow-request-log.ts` is left out: the fix needs no change there.

The story declared no touches before this plan. It has no folder touch and no `after`.

Figures:

- Forecast 20m, delivery 2026-12-16T11:09:00Z, raised from `flai forecast`'s 8m (94 s per unit of size times size 5). The work includes running keep's spec many times to show the fix holds. S-0097, tower's twin fix, took 31m against a 15m forecast, and S-0104 was forecast 20m for similar work. The delivery is flai's 10:57 moved by the 12 minutes added.
- Cost of delay 5.00 USD a week, as `flai cod` answers: 2m lost per 168h cycle at 150 USD an hour, from the operator's input. It stands: until I-0096 is closed, a keep tier that fails there records an instance and reruns (D-0149).

Tasks: T-0513 (layer 1) moves the held-open case onto the fake clock and adds the reproducing case. T-0514 (layer 2, after T-0513) closes I-0096, naming T-0513's commit.

Tower's spec, `tower/spec/behavior/slow-request-log.spec.ts:121`, makes the same real-clock assertion. It is out of this story's scope and is proposed on the plan's thread.
