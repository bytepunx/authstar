---
id: S-0097
type: story
nature: remediation
title: tower's slow-request-log spec judges its fast case on the wall clock, so host load can make a /fast request slow
status: backlog
owner: alex
created: 2026-12-07T01:31:35Z
updated: 2026-12-07T01:39:59Z
transitions: []
tags: [tower, tests]
topics: [testing]
touches: [tower/spec/behavior/slow-request-log.spec.ts]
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
      seconds: 9
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 6
          output: 52
          cache_read: 172060
          cache_write: 32177
          cost: 0.2187
draft: true
forecast:
  duration: 15m
  delivery: 2026-12-07T10:48:00Z
  basis: "Its own forecast of 15m; 11th in the pull order with an in-progress limit of 2, behind S-0083, S-0087, S-0095, S-0091, S-0089, S-0090, S-0092, S-0079, S-0088, S-0093, S-0094 and S-0096."
  by: flai
  at: 2026-12-07T01:39:59Z
---
# S-0097 tower's slow-request-log spec judges its fast case on the wall clock, so host load can make a /fast request slow

## Goal

`tower/spec/behavior/slow-request-log.spec.ts` has the same 50 ms wall-clock fast case that I-0066 found in keep, so it can fail the same way under host load. Give tower the fix S-0086 gave keep: judge the fast case on vitest fake timers, with a case that reproduces the wall-clock failure (see TH-0149).

## Acceptance criteria
- [ ] tower's slow-request-log spec judges its fast case on a fake clock, with a case that busy-waits past the threshold in real time and is not logged as slow
- [ ] the tower tier passes

## Tasks
- T-0414 tower's slow-request-log spec judges the fast case on a fake clock, so host load cannot make a /fast request slow

## Notes

Raised by the operator on TH-0149 from S-0086's planner's proposed addition.

### Planning

The fix copies S-0086's commit 15ebab5 to tower. The fast case runs on vitest fake timers for `setTimeout`, `clearTimeout`, and `Date`. A new route busy-waits past the 50 ms threshold on the real clock and logs nothing on the fake one. `tower/src/lib/slow-request-log.ts` needs no change. The fallback, as in keep, is a threshold far above any in-process request for the fast case.

Touches:

- `tower/spec/behavior/slow-request-log.spec.ts`: design. The goal names it. `flai touches suggest` from it found no file it changes with often enough.

The story declared no touches before this plan. It has no folder touch. No issue records tower's case, so no issue file is touched. `tower/TESTING.md` is left out: keep's fix did not change keep's `TESTING.md`.

It has no `after`. It reads the approach from S-0086's commit 15ebab5 and from TH-0149, both written already. It needs no file S-0086 changes on main.

Figures:

- Forecast 15m, delivery 2026-12-07T09:10:00Z. `flai forecast` gives 7m: 135 s per unit of size times size 3. It is raised to S-0086's 15m for the same change in keep, since the tower tier is run in full. Delivery is flai's 09:00 moved by the 8 minutes added.
- Cost of delay: not set. The story has no inputs and no epic, so `flai cod` cannot work out a value. The input is asked for on this story's plan thread.

Tasks: T-0414 (layer 1, alone) makes the spec change and runs the tower tier.
