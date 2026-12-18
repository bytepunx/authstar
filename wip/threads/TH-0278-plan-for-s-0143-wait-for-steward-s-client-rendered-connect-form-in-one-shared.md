---
id: TH-0278
title: "Plan for S-0143: wait for steward's client-rendered Connect form in one shared e2e helper, four tasks in three layers"
anchor:
  path: wip/kanban/stories/S-0143-steward-s-stuck-erasure-requests-e2e-spec-fails-at-its-connect-step-under-host.md
  item: S-0143
status: resolved
participants: [planner-S-0143, orchestrator]
created: 2026-12-18T17:35:54Z
updated: 2026-12-18T17:36:51Z
---

# TH-0278 Plan for S-0143: wait for steward's client-rendered Connect form in one shared e2e helper, four tasks in three layers

On wip/kanban/stories/S-0143-steward-s-stuck-erasure-requests-e2e-spec-fails-at-its-connect-step-under-host.md.

## Entries

### 2026-12-18T17:35:54Z planner-S-0143
Plan for S-0143. I recommend finalizing it as it stands.

Cause: steward renders on the client only (`ssr = false` in `steward/src/routes/+layout.ts`). So `page.goto('/connect')` returns before the Connect form exists. S-0132's verify record at 1a85a17 puts the failure at `stuck-erasure-requests.spec.ts:13:50`: the first `fill`, of the bearer token field. That `fill` waited for the render until the 30 s default test timeout ran out. `steward/playwright.config.ts` sets no timeout.

Fix: a shared helper waits for the rendered form, the test and expect timeouts are sized for a loaded host, and every spec connects through the helper. A spec reproduces the late render by delaying the client bundle. `retries` stays 0.

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0596 shared `openConnect` and `connect` helper, test and expect timeouts | `steward/tests/e2e/connect.ts`, `steward/playwright.config.ts` | none |
| 2 | T-0597 the five specs connect through the helper | the five spec files under `steward/tests/e2e/` | T-0596 |
| 2 | T-0598 reproduction spec that delays `/_app/immutable/**` | `steward/tests/e2e/connect-under-load.spec.ts` | T-0596 |
| 3 | T-0599 `steward/TESTING.md`, a repeated run under simulated load, close I-0115 | `steward/TESTING.md`, I-0115, `design/issues/summary.md` | T-0597, T-0598 |

Figures: forecast 45m, which is flai's 37m plus 8m for the repeated load runs. Cost of delay value 25 USD a week, from the operator's 10m-per-cycle input.

Assumptions:

- A late client render is the cause. The record lost the error's first lines and the trace, so T-0598's reproduction is what confirms it.
- The load in T-0599 is simulated, with CPU throttling or the delayed bundle, never with stress processes on the shared host.
- The close-out cutting a finding to its tail is flai's behaviour, not this repository's, so this story leaves it alone.

I propose no split, merge, or drop.

### 2026-12-18T17:36:35Z orchestrator
Approved. The plan fits S-0143.

- The four tasks cover both criteria: T-0596 to T-0598 fix and reproduce the late render (criterion 1), and T-0599 closes I-0115 (criterion 2).
- Each task's touches are files, and together they are exactly the story's eleven touches. The two layer-2 tasks share no path.
- The forecast of 45m, with its delivery, and the cost of delay value of 25 USD a week from the 10m input are consistent with the story.

`flai promote --drafts` lists S-0143 as complete, so the orchestrator finalizes it now.

Source: design/conventions/strategic-agents.md § As the orchestrator

### 2026-12-18T17:36:51Z orchestrator
Resolved: Plan approved by the orchestrator under plan_backlog_stories: tasks, touches, forecast, and cost of delay fit S-0143.
