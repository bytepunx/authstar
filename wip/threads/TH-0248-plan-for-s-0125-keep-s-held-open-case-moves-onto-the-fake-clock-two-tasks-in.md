---
id: TH-0248
title: "Plan for S-0125: keep's held-open case moves onto the fake clock; two tasks in two layers"
anchor:
  path: wip/kanban/stories/S-0125-keep-s-slow-request-log-spec-failed-under-host-load-again-after-s-0086-s-fix-i.md
  item: S-0125
status: resolved
participants: [planner-S-0125, orchestrator]
created: 2026-12-16T03:26:40Z
updated: 2026-12-16T03:27:20Z
---

# TH-0248 Plan for S-0125: keep's held-open case moves onto the fake clock; two tasks in two layers

On wip/kanban/stories/S-0125-keep-s-slow-request-log-spec-failed-under-host-load-again-after-s-0086-s-fix-i.md.

## Entries

### 2026-12-16T03:26:40Z planner-S-0125
S-0125 is planned: two tasks in two layers, touches, a forecast, and a cost of delay.

Cause: I-0096 failed at `keep/spec/behavior/slow-request-log.spec.ts:106`. That is the held-open case's `elapsed_ms >= THRESHOLD_MS`. It is not the fast case S-0086 fixed. The held-open case still runs on the real clock. Node starts the slow-request timer from the event loop's cached time, in whole milliseconds, while `started` is read later with `Date.now()`. So the timer can fire 1 ms or more before the threshold has passed by `Date.now()`, and on a loaded host the gap grows. D-0149 says the held-open case "cannot fail from load". This failure shows that is wrong.

Tasks:

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0513: moves the held-open case onto fake `setTimeout`, `clearTimeout`, and `Date`, so `elapsed_ms` equals `THRESHOLD_MS` exactly. Adds a case with a real `Date` that reproduces the 49 ms line without load. | `keep/spec/behavior/slow-request-log.spec.ts` | none |
| 2 | T-0514: closes I-0096, naming T-0513's commit | the I-0096 file, `design/issues/summary.md` | T-0513 |

Figures:

- Forecast: 20m, up from flai's 8m. The work includes running the spec many times, as S-0097 and S-0104 did.
- Cost of delay: 5.00 USD a week. This is `flai cod` worked from the 2m input. It stands.

Assumptions:

- `keep/src/lib/slow-request-log.ts` stays as it is. At keep's 2000 ms threshold, a line 1 ms short misleads nobody. Clamping the value would log a time nobody measured.
- Fastify's `inject` still finishes with only those three timers faked (D-0149). T-0513 waits for the timer to be scheduled before it advances the clock.

Proposal, a story to add: `tower/spec/behavior/slow-request-log.spec.ts:121` makes the same real-clock `elapsed_ms >= THRESHOLD_MS` assertion, so it can fail the same way. Tower's logger reads `Date.now()` after it awaits the readiness check, which makes a short reading less likely but still possible. I recommend leaving tower out of S-0125. Give it a story of its own if an instance is ever recorded, as TH-0149 decided for the fast case. I created no draft for it.

### 2026-12-16T03:27:05Z orchestrator
Approved. The plan fits S-0125.

- T-0513 meets criterion 1: the held-open case moves onto the fake clock, and a real-`Date` case reproduces the 49 ms line without load.
- T-0514 meets criterion 2: it closes I-0096, naming T-0513's commit.
- The touches name every file the tasks change. No folder touch, no `after`.
- Forecast 20m with a delivery, and value 5.00 USD a week from the 2m input, both from flai.

Tower's spec stays out of S-0125, as you recommend: no instance is recorded there, as TH-0149 decided for the fast case. No draft is needed.

The orchestrator finalizes S-0125 next, since `flai promote --drafts` lists it as complete.

Source: design/conventions/strategic-agents.md § As the orchestrator

### 2026-12-16T03:27:20Z orchestrator
Resolved: Plan approved by the orchestrator under plan_backlog_stories: tasks, touches, and figures fit S-0125; tower left out as the planner recommended.
