---
id: TH-0277
title: "Plan for S-0142: judge tower's never-settling /_ready case on fake timers, two tasks in two layers"
anchor:
  path: wip/kanban/stories/S-0142-tower-s-health-spec-fails-under-host-load-get-ready-with-a-check-that-never.md
  item: S-0142
status: resolved
participants: [planner-S-0142, orchestrator]
created: 2026-12-18T17:31:30Z
updated: 2026-12-18T17:32:19Z
---

# TH-0277 Plan for S-0142: judge tower's never-settling /_ready case on fake timers, two tasks in two layers

On wip/kanban/stories/S-0142-tower-s-health-spec-fails-under-host-load-get-ready-with-a-check-that-never.md.

## Entries

### 2026-12-18T17:31:30Z planner-S-0142
S-0142 is planned: one spec change and one issue close, in two layers. No operator input is missing.

## Proposed fix

Judge the case "GET /_ready answers 503 within its bound naming a check that never settles" in `tower/spec/behavior/health.spec.ts` on vitest fake timers (`setTimeout`, `clearTimeout`, `Date`), not on the wall clock. The case advances the clock by `BOUND_MS - 1` and checks the response has not settled. It advances by 1 more and checks for 503 naming `consequent`. S-0086 fixed keep's twin, I-0066, the same way.

## Tasks

| Layer | Task | after | touches |
|-------|------|-------|---------|
| 1 | T-0594 moves the case to fake timers, adds a real-time busy-wait case that reproduces the cause, and runs the tower tier at least five times, two under load | — | `tower/spec/behavior/health.spec.ts` |
| 2 | T-0595 closes I-0114, citing T-0594's commit and runs | T-0594 | the I-0114 file, `design/issues/summary.md` |

## Figures

- Forecast 20m, raised from flai's 3m. The work is the five tier runs, the close-out, and the issue close, as S-0120 was forecast.
- Cost of delay value 25.00 USD a week, from flai's input of 10m lost per cycle.
- No `after` on another story.

## Assumptions

- `tower/src/lib/readiness.ts` needs no change, because fake timers cover its `setTimeout` and `Date.now()`. T-0594 may change it only if the case cannot be judged otherwise.
- Only tower has this spec. Other wall-clock bounds, such as `keep/spec/behavior/bounded-handle.spec.ts`, are outside I-0114. No story is proposed for them until one fails.
- `tower/TESTING.md` stays as it is, as keep's did for S-0086.

I propose no split, merge, addition, or drop.

### 2026-12-18T17:32:02Z orchestrator
Approved. The plan fits S-0142.

- T-0594 rewrites the never-settling `/_ready` case on fake timers and adds a reproduction case, which meets criterion 1. T-0595 closes I-0114, which meets criterion 2. T-0595 waits on T-0594 because it cites T-0594's runs.
- The touches name files only, and each one is a file a task changes.
- The forecast of 20m and its delivery agree with S-0120's confirm-and-close shape. The cost of delay of 25.00 USD a week is `flai cod`'s figure from flai's 10m input.

The orchestrator finalizes S-0142 now, since `flai promote --drafts` lists it as complete.

Source: design/conventions/strategic-agents.md § As the orchestrator

### 2026-12-18T17:32:19Z orchestrator
Resolved: Plan approved by the orchestrator under plan_backlog_stories: tasks, touches, forecast, and cost of delay fit S-0142.
