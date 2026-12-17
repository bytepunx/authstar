---
id: S-0109
type: story
nature: remediation
title: haberdasher 2.0.0's hash queue never settles a caller's promise when its task rejects, so a failed consequent command hangs its caller with nothing logged
status: done
owner: bytepunx
created: 2026-12-08T05:38:50Z
updated: 2026-12-17T08:24:51Z
transitions:
  - to: ready
    at: 2026-12-16T06:12:20Z
    by: orchestrator
  - to: in-progress
    at: 2026-12-16T07:50:46Z
    by: agent-S-0109
  - to: review
    at: 2026-12-17T04:51:28Z
    by: agent-S-0109
  - to: in-progress
    at: 2026-12-17T04:57:37Z
    by: flai
  - to: review
    at: 2026-12-17T05:09:17Z
    by: agent-S-0109
  - to: done
    at: 2026-12-17T08:24:51Z
    by: bytepunx
blocked:
  - from: 2026-12-16T07:52:03Z
    until: 2026-12-17T04:05:39Z
    reason: awaiting the operator on TH-0264
tags: [keep, tower, herald]
topics: [node, dependencies]
touches: [keep/package.json, keep/package-lock.json, keep/spec/behavior/haberdasher-queue.spec.ts, keep/src/lib/bounded-handle.ts, tower/package.json, tower/package-lock.json, tower/spec/behavior/haberdasher-queue.spec.ts, herald/package.json, herald/package-lock.json, herald/spec/behavior/haberdasher-queue.spec.ts, design/tech/tech-stack.md, design/issues/I-0059-haberdasher-2-0-0-s-hash-queue-never-settles-a-caller-s-promise-when-its-task.md, design/issues/summary.md, design/issues/I-0102-flai-check-finds-roles-baseline-outside-the-story-at-close-out.md, design/issues/I-0104-the-move-to-review-rebases-a-story-s-branch-over-a-wip-only-main-commit-so-a.md, design/issues/I-0112-flai-check-finds-manifest-roles-outside-the-story-at-close-out.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 3861
  priced_by: harness
  empty_wakes: 1
  turns:
    - day: 2026-12-16
      work: 13
    - day: 2026-12-17
      ceremony: 2
      empty_wakes: 1
      work: 49
  subagents:
    - type: fork
      runs: 3
      calls: 35
      cost: 1.824
      last: 2026-12-17T04:06:29Z
  models:
    - model: claude-opus-5-5
      input: 236
      output: 39388
      cache_read: 14877640
      cache_write: 331317
      cost: 6.2532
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
      seconds: 102
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 48
          output: 352
          cache_read: 1239927
          cache_write: 352201
          cost: 1.7066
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
  delivery: 2026-12-16T15:20:00Z
  basis: "Its own forecast of 1h; 1st in the pull order with an in-progress limit of 2, behind S-0107."
  by: flai
  at: 2026-12-16T07:50:39Z
finalized:
  by: bytepunx
  at: 2026-12-09T05:17:52Z
---
# S-0109 haberdasher 2.0.0's hash queue never settles a caller's promise when its task rejects, so a failed consequent command hangs its caller with nothing logged

## Goal

This story remediates [I-0059](../../../design/issues/I-0059-haberdasher-2-0-0-s-hash-queue-never-settles-a-caller-s-promise-when-its-task.md), "haberdasher 2.0.0's hash queue never settles a caller's promise when its task rejects, so a failed consequent command hangs its caller with nothing logged". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0059 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0059 is closed with `flai issue close I-0059 --reason` saying what fixed it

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
- 2026-12-17T04:57:37Z: moved to in-progress: flai serve's checks of S-0109 against its kluster namespace ended failed, at the check golden-path, at commit 4f8838e6a5e7
