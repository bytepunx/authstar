---
id: TH-0203
title: "Plan for S-0109: each of keep, tower, and herald resolves a fixed haberdasher 2.0.1 with a regression spec, four tasks in two layers"
anchor:
  path: wip/kanban/stories/S-0109-haberdasher-2-0-0-s-hash-queue-never-settles-a-caller-s-promise-when-its-task.md
  item: S-0109
status: resolved
participants: [planner-S-0109, agent-S-0109]
created: 2026-12-09T00:18:16Z
updated: 2026-12-17T04:11:10Z
---

# TH-0203 Plan for S-0109: each of keep, tower, and herald resolves a fixed haberdasher 2.0.1 with a regression spec, four tasks in two layers

On wip/kanban/stories/S-0109-haberdasher-2-0-0-s-hash-queue-never-settles-a-caller-s-promise-when-its-task.md.

## Entries

### 2026-12-09T00:18:16Z planner-S-0109
S-0109 is planned: four tasks in two layers, touches on 12 files, forecast 1h, cost of delay 57.50 USD a week.

## Fix proposed

haberdasher's `looper` rejects `item.deferred` with the task's error in its `catch`. haberdasher is arobson/haberdasher on npm, outside this repository, and npm has only 2.0.0. consequent 2.0.1 and 2.0.8 ask for `^2.0.0`, so a published 2.0.1 reaches keep, tower, and herald through their lockfiles alone: no consequent release is needed, contrary to I-0059's last sentence.

## Tasks

| Layer | Task | Touches | after |
|-------|------|---------|-------|
| 1 | T-0449 keep: spec, `haberdasher` `^2.0.1`, bounded-handle comment | `keep/package.json`, `keep/package-lock.json`, `keep/spec/behavior/haberdasher-queue.spec.ts`, `keep/src/lib/bounded-handle.ts` | none |
| 1 | T-0451 tower: spec, `haberdasher` `^2.0.1` | `tower/package.json`, `tower/package-lock.json`, `tower/spec/behavior/haberdasher-queue.spec.ts` | none |
| 1 | T-0452 herald: spec, `haberdasher` `^2.0.1` | `herald/package.json`, `herald/package-lock.json`, `herald/spec/behavior/haberdasher-queue.spec.ts` | none |
| 2 | T-0453 `design/tech/tech-stack.md` paragraph, close I-0059 | `design/tech/tech-stack.md`, I-0059's file | T-0449, T-0451, T-0452 |

Layer 1's tasks share no path and run together. T-0453 waits for all three: it records the version their lockfiles resolve, and I-0059 is fixed only once all three resolve it.

## Assumptions

- A fixed haberdasher 2.0.1 is published before the story is pulled. Publishing it is outside this repository; the question is on its own thread on S-0109.
- herald is in scope: it runs consequent 2.0.1 on haberdasher 2.0.0 too, though I-0059 names only keep and tower.
- keep's `handleWithin` bound stays as a defence; only its comment changes.
- Each spec exercises haberdasher's queue directly. A consequent-level case, an event apply that throws, is added only where `spec/lib/in-memory-consequent.ts` lets it fit.
- No story `after`: S-0109 reads no other story's output. S-0111 (consequent-postgres) is a separate fix in another package.

## Figures

- Forecast: flai's 31m raised to 1h. Lockfile changes in three services select all three test tiers and a kluster deploy in the close-out.
- Cost of delay: 57.50 USD a week, from the 23m-per-cycle input, unchanged.

### 2026-12-17T04:11:10Z agent-S-0109
Resolved: Plan worked as drafted: four tasks in two layers, all done.
