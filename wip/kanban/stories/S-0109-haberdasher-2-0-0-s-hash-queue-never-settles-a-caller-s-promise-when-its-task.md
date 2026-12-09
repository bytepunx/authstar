---
id: S-0109
type: story
nature: remediation
title: haberdasher 2.0.0's hash queue never settles a caller's promise when its task rejects, so a failed consequent command hangs its caller with nothing logged
status: backlog
owner: bytepunx
created: 2026-12-08T05:38:50Z
updated: 2026-12-09T00:18:05Z
transitions: []
tags: [keep, tower, herald]
topics: [node, dependencies]
touches: [keep/package.json, keep/package-lock.json, keep/spec/behavior/haberdasher-queue.spec.ts, keep/src/lib/bounded-handle.ts, tower/package.json, tower/package-lock.json, tower/spec/behavior/haberdasher-queue.spec.ts, herald/package.json, herald/package-lock.json, herald/spec/behavior/haberdasher-queue.spec.ts, design/tech/tech-stack.md, design/issues/I-0059-haberdasher-2-0-0-s-hash-queue-never-settles-a-caller-s-promise-when-its-task.md]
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
      seconds: 14
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 21
          output: 2100
          cache_read: 1130524
          cache_write: 16358
          cost: 0.5399
    - kind: orchestrator
      seconds: 19
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 10
          output: 57
          cache_read: 409371
          cache_write: 49122
          cost: 0.4899
draft: true
cost_of_delay:
  inputs:
    time_lost_per_cycle: 23m
    by: flai
    at: 2026-12-08T05:38:50Z
  value: 57.5
  by: planner-S-0109
  at: 2026-12-09T00:17:29Z
forecast:
  duration: 1h
  delivery: 2026-12-09T11:35:00Z
  basis: "flai forecast's 31m (129 s per unit over 23 remediation stories, size 14) raised to 1h: lockfile changes in keep, tower, and herald select all three services' test tiers and a kluster deploy in the close-out, which ran 6-7 min a round for recent three-service stories; it also assumes haberdasher 2.0.1 is published before the story is pulled."
  by: planner-S-0109
  at: 2026-12-09T00:17:29Z
---
# S-0109 haberdasher 2.0.0's hash queue never settles a caller's promise when its task rejects, so a failed consequent command hangs its caller with nothing logged

## Goal

This story remediates [I-0059](../../../design/issues/I-0059-haberdasher-2-0-0-s-hash-queue-never-settles-a-caller-s-promise-when-its-task.md), "haberdasher 2.0.0's hash queue never settles a caller's promise when its task rejects, so a failed consequent command hangs its caller with nothing logged". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0059 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0059 is closed with `flai issue close I-0059 --reason` saying what fixed it

## Tasks
- T-0449 keep resolves haberdasher 2.0.1, and a spec shows a rejecting hash-queue task rejects its caller
- T-0451 tower resolves haberdasher 2.0.1, and a spec shows a rejecting hash-queue task rejects its caller
- T-0452 herald resolves haberdasher 2.0.1, and a spec shows a rejecting hash-queue task rejects its caller
- T-0453 tech-stack.md records the haberdasher 2.0.1 floor and why, and I-0059 is closed

## Notes

Cost of delay inputs set by flai from I-0059. time_lost_per_cycle 23m: 30m per occurrence × 1 occurrence ÷ 1.3 cycles of 168h (first reported 2026-11-28T22:53:36Z, 9.3 days before this story).

### Planning

Proposed fix, from I-0059's one instance: haberdasher's `looper` must reject `item.deferred` with the task's error in its `catch`. haberdasher is a third-party package, arobson/haberdasher on npm, outside this repository; npm lists only 2.0.0 today (checked 2026-12-09). consequent 2.0.1 and 2.0.8 ask for `haberdasher` `^2.0.0`, so a fixed 2.0.1 reaches keep, tower, and herald through their lockfiles alone, with no consequent release, contrary to the issue's last sentence. Each service then asks for `haberdasher` `^2.0.1` itself, as they do for `node-flakes` `^2.1.1` (`design/tech/tech-stack.md`), so that no lockfile keeps a nested 2.0.0. The plan assumes the operator publishes that 2.0.1; the plan's thread asks, and names a patch kept in this repository as the alternative.

Touches, each with where it came from:

| Touch | From |
|-------|------|
| `keep/package.json`, `tower/package.json`, `herald/package.json` | layout: each asks for the fixed haberdasher; co-change: `keep/package.json` changed with `keep/package-lock.json` in 14 of 15 commits |
| `keep/package-lock.json`, `tower/package-lock.json`, `herald/package-lock.json` | layout: each resolves haberdasher 2.0.0 today, through consequent |
| `keep/spec/behavior/haberdasher-queue.spec.ts`, `tower/spec/behavior/haberdasher-queue.spec.ts`, `herald/spec/behavior/haberdasher-queue.spec.ts` | criteria 1: the regression spec, new in each service, beside `bounded-handle.spec.ts` and `boot-consequent.spec.ts` |
| `keep/src/lib/bounded-handle.ts` | layout: its comment names I-0059 as the leading hypothesis of I-0056; the bound stays as a defence, the comment says I-0059 is fixed |
| `design/tech/tech-stack.md` | design: its tower, keep, herald section records pinned transitive versions and why, as for `node-flakes` |
| `design/issues/I-0059-…md` | criteria 2: `flai issue close` writes it |

No folder touch and no `after`: the story reads no other story's output.

Figures:

- Forecast: `flai forecast` gave 31m (129 s per unit of size over 23 remediation stories, size 14). Raised to 1h, because lockfile changes in three services select each one's test tiers and the close-out's kluster deploy, which took 6–7 min a round for recent three-service stories, and a close-out may run twice. Delivery moved by the same 29m.
- Cost of delay: `flai cod` gave 57.50 USD a week from the 23m per cycle input at 150 USD an hour. It stands: keep's webhook path already bounds each consequent call (`keep/src/lib/bounded-handle.ts`), so the hang costs a 500 and a Stripe redelivery there, but tower's and herald's commands have no bound.
