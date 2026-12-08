---
id: S-0097
type: story
nature: remediation
title: tower's slow-request-log spec judges its fast case on the wall clock, so host load can make a /fast request slow
status: done
owner: alex
created: 2026-12-07T01:31:35Z
updated: 2026-12-08T00:01:32Z
transitions:
  - to: ready
    at: 2026-12-07T22:15:41Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-07T23:09:43Z
    by: agent-S-0097
  - to: review
    at: 2026-12-07T23:12:21Z
    by: agent-S-0097
  - to: in-progress
    at: 2026-12-07T23:25:52Z
    by: flai
  - to: review
    at: 2026-12-07T23:53:41Z
    by: agent-S-0097
  - to: done
    at: 2026-12-08T00:01:32Z
    by: bytepunx
tags: [tower, tests]
topics: [testing]
touches: [tower/spec/behavior/slow-request-log.spec.ts, design/issues/I-0085-keep-s-stripe-key-validation-swallows-stripe-s-error-and-logs-nothing-so-a-400.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1852
  priced_by: harness
  turns:
    - day: 2026-12-07
      ceremony: 4
      work: 92
  models:
    - model: claude-opus-5-5
      input: 208
      output: 23320
      cache_read: 16422161
      cache_write: 200063
      cost: 5.3522
  strategic:
    - kind: planner
      seconds: 10
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 9
          output: 227
          cache_read: 705893
          cache_write: 2414
          cost: 0.2795
    - kind: orchestrator
      seconds: 120
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 88
          output: 624
          cache_read: 2637350
          cache_write: 344568
          cost: 3.1998
cost_of_delay:
  inputs:
    time_lost_per_cycle: 5m
    by: alex
    at: 2026-12-07T04:39:54Z
  value: 12.5
  by: agent
  at: 2026-12-07T04:40:00Z
forecast:
  duration: 15m
  delivery: 2026-12-08T03:13:00Z
  basis: "Its own forecast of 15m; 3rd in the pull order with an in-progress limit of 2, behind S-0092, S-0094 and S-0096."
  by: flai
  at: 2026-12-07T23:09:38Z
finalized:
  by: alex
  at: 2026-12-07T04:40:16Z
---
# S-0097 tower's slow-request-log spec judges its fast case on the wall clock, so host load can make a /fast request slow

## Goal

`tower/spec/behavior/slow-request-log.spec.ts` has the same 50 ms wall-clock fast case that I-0066 found in keep, so it can fail the same way under host load. Give tower the fix S-0086 gave keep: judge the fast case on vitest fake timers, with a case that reproduces the wall-clock failure (see TH-0149).

## Acceptance criteria
- [x] tower's slow-request-log spec judges its fast case on a fake clock, with a case that busy-waits past the threshold in real time and is not logged as slow
- [x] the tower tier passes

## Tasks
- T-0414 tower's slow-request-log spec judges the fast case on a fake clock, so host load cannot make a /fast request slow

## Notes

Raised by the operator on TH-0149 from S-0086's planner's proposed addition.

### Planning

The fix copies S-0086's change to keep's spec, commit 1846a027 on main, to tower. The fast case runs on vitest fake timers for `setTimeout`, `clearTimeout`, and `Date`. A new route busy-waits past the 50 ms threshold on the real clock and logs nothing on the fake one. `tower/src/lib/slow-request-log.ts` needs no change. The fallback, as in keep, is a threshold far above any in-process request for the fast case.

Touches:

- `tower/spec/behavior/slow-request-log.spec.ts`: design. The goal names it. `flai touches suggest` from it found no file it changes with often enough.

The story declared no touches before this plan. It has no folder touch. No issue records tower's case, so no issue file is touched. `tower/TESTING.md` is left out: keep's fix did not change keep's `TESTING.md`.

It has no `after`. It follows the approach of S-0086, which is done, and TH-0149.

Figures:

- Forecast 15m. `flai forecast` gives 7m: 135 s per unit of size times size 3. It is raised to S-0086's 15m for the same change in keep, since the tower tier is run in full. flai's replan sets the delivery from the pull order.
- Cost of delay: not set. The story has no inputs and no epic, so `flai cod` cannot work out a value. The input is asked for on TH-0171.

Tasks: T-0414 (layer 1, alone) makes the spec change and runs the tower tier.
- 2026-12-07T23:25:52Z: moved to in-progress: flai serve's checks of S-0097 against its kluster namespace ended failed, at the check golden-path, at commit 93784043b877
