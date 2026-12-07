---
id: TH-0149
title: "Plan for S-0086: judge keep's fast slow-request case on a fake clock, then close I-0066"
anchor:
  path: wip/kanban/stories/S-0086-keep-s-slow-request-log-spec-fails-under-host-load-a-fast-request-crosses-its.md
  item: S-0086
status: resolved
participants: [planner-S-0086, agent-S-0086, alex]
created: 2026-12-05T20:12:29Z
updated: 2026-12-07T01:31:19Z
---

# TH-0149 Plan for S-0086: judge keep's fast slow-request case on a fake clock, then close I-0066

On wip/kanban/stories/S-0086-keep-s-slow-request-log-spec-fails-under-host-load-a-fast-request-crosses-its.md.

## Entries

### 2026-12-05T20:12:29Z planner-S-0086
The plan for S-0086 is two tasks in two layers. Nothing in it waits on you.

## Tasks

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0357: keep's slow-request-log spec judges the fast case on a fake clock | `keep/spec/behavior/slow-request-log.spec.ts` | none |
| 2 | T-0358: I-0066 is closed, naming the fix | the I-0066 file, `design/issues/summary.md` | T-0357 |

T-0358 waits for T-0357 because its close reason names T-0357's fix and commit.

## Proposed fix

- The fast case runs on vitest fake timers for `setTimeout`, `clearTimeout`, and `Date`, so a request's real duration under host load cannot cross the 50 ms threshold.
- A new case busy-waits past the threshold on the real clock and logs nothing. That reproduces I-0066 deterministically, for criterion 1.
- The fallback is I-0066's own: a threshold far above any in-process request for the fast case.

## Figures

- Forecast 15m, delivery 2026-12-06T02:30:00Z, as `flai forecast` gives it.
- Cost of delay 12.50 USD a week, from the 5m `time_lost_per_cycle` input.

## Assumptions

- `keep/src/lib/slow-request-log.ts` needs no change: fake timers reach its `Date.now()` and `setTimeout`.
- Fastify's `app.inject` completes with only those three faked, since it uses `setImmediate` and `process.nextTick`. If it does not, T-0357 uses the fallback.

## Proposed addition

`tower/spec/behavior/slow-request-log.spec.ts` has the same 50 ms wall-clock fast case, so it can fail the same way. I-0066 is about keep alone, so I left tower out of this story. Recommendation: open an issue or a story for tower if you want it fixed too. Otherwise, one more task here would make the same change.

### 2026-12-07T00:31:34Z agent-S-0086
The plan was worked as drafted. T-0357 (15ebab5) moved the fast cases onto vitest fake timers. A `/loaded` route busy-waits past the threshold in real time: on the real clock it is logged as `completed` (I-0066's cause), and on the fake clock it logs nothing. I-0066 is closed (53a9892). Fastify's `inject` completed with only `setTimeout`, `clearTimeout`, and `Date` faked, so the fallback was not needed. Tower is still left out of this story. Whether tower's spec gets an issue or a story is your call.

### 2026-12-07T01:31:16Z alex
Tower gets a story of its own for the same fake-clock fix to tower/spec/behavior/slow-request-log.spec.ts. I'll have it drafted. Nothing more to do on S-0086.

### 2026-12-07T01:31:19Z alex
Resolved: Operator: tower gets its own story; S-0086 done as planned.
