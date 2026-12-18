---
id: S-0143
type: story
nature: remediation
title: steward's stuck-erasure-requests e2e spec fails at its connect step under host load, in a close-out of a story that does not change steward
status: ready
owner: bytepunx
created: 2026-12-18T17:23:30Z
updated: 2026-12-18T17:37:32Z
transitions:
  - to: ready
    at: 2026-12-18T17:37:32Z
    by: orchestrator
tags: [steward, testing]
topics: [testing, steward, sveltekit]
touches: [steward/tests/e2e/connect.ts, steward/playwright.config.ts, steward/tests/e2e/stuck-erasure-requests.spec.ts, steward/tests/e2e/tenant-activity.spec.ts, steward/tests/e2e/tenant-stuck-erasures.spec.ts, steward/tests/e2e/operator-console.spec.ts, steward/tests/e2e/error-page.spec.ts, steward/tests/e2e/connect-under-load.spec.ts, steward/TESTING.md, design/issues/I-0115-steward-s-stuck-erasure-requests-e2e-spec-fails-at-its-connect-step-under-host.md, design/issues/summary.md]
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
      seconds: 271
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 61
          output: 2268
          cache_read: 3177209
          cache_write: 128296
          cost: 1.4742
    - kind: orchestrator
      seconds: 113
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 44
          output: 395
          cache_read: 1688012
          cache_write: 256361
          cost: 2.1115
cost_of_delay:
  inputs:
    time_lost_per_cycle: 10m
    by: flai
    at: 2026-12-18T17:23:30Z
  value: 25
  by: planner-S-0143
  at: 2026-12-18T17:35:36Z
forecast:
  duration: 45m
  delivery: 2026-12-19T07:57:00Z
  basis: flai forecast's 37m (169 s per unit over 34 done remediation stories, size 13) plus 8m for the steward e2e runs repeated under simulated load that T-0599 asks for
  by: planner-S-0143
  at: 2026-12-18T17:35:36Z
finalized:
  by: orchestrator
  at: 2026-12-18T17:36:58Z
---
# S-0143 steward's stuck-erasure-requests e2e spec fails at its connect step under host load, in a close-out of a story that does not change steward

## Goal

This story remediates [I-0115](../../../design/issues/I-0115-steward-s-stuck-erasure-requests-e2e-spec-fails-at-its-connect-step-under-host.md), "steward's stuck-erasure-requests e2e spec fails at its connect step under host load, in a close-out of a story that does not change steward". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0115 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0115 is closed with `flai issue close I-0115 --reason` saying what fixed it

## Tasks
- T-0596 A shared steward e2e connect helper waits for the client-rendered Connect form, inside a test timeout sized for host load
- T-0597 Every steward e2e spec opens and connects through the shared helper instead of its own copy
- T-0598 A steward e2e spec reproduces I-0115 by delaying steward's client bundle, and connects through the delay
- T-0599 steward/TESTING.md names the connect helper and the load budget, the tier passes repeated under simulated load, and I-0115 is closed

## Notes

Cost of delay inputs set by flai from I-0115. time_lost_per_cycle 10m: 10m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-18T00:41:06Z, 0.7 days before this story; under one cycle counts as one).

### Planning

#### Cause, from the instance

S-0132's verify record at 1a85a17 (`.flai-cache/verify/S-0132/1a85a17….json`, steward step) puts the failure at `stuck-erasure-requests.spec.ts:13:50`. That is the `fill` of the bearer token field, the first action after `page.goto('/connect')`. I-0115's text names the `Acting as` step on the next line. The record kept only the tail of the error, so its type is lost, and the trace went with S-0132's worktree.

Steward renders on the client only: `steward/src/routes/+layout.ts` sets `ssr = false`. The Connect form exists only once the client bundle has loaded and rendered, after the `load` event that `goto` returns on. On a loaded host the `fill` waits for that render, and the 30 s default test timeout runs out first: `steward/playwright.config.ts` sets no `timeout`. The other 32 tests passed in 45.9 s, so this test alone spent about 30 s.

#### Proposed fix

- A shared helper waits for the rendered form, with its own timeout and a message that names the render.
- The test and expect timeouts are sized for a loaded host.
- Every spec connects through the helper.
- A spec delays the client bundle to reproduce the late render without loading the shared host.
- `retries` stays 0, so a later flake still shows.

#### Touches

| Touch | Source |
|-------|--------|
| `steward/tests/e2e/stuck-erasure-requests.spec.ts` | design: I-0115 names it |
| `steward/tests/e2e/connect.ts` | layout: new shared helper beside the specs |
| `steward/playwright.config.ts` | layout: the test and expect timeouts |
| `steward/tests/e2e/tenant-activity.spec.ts`, `tenant-stuck-erasures.spec.ts`, `operator-console.spec.ts`, `error-page.spec.ts` | layout: each holds a copy of the same connect steps |
| `steward/tests/e2e/connect-under-load.spec.ts` | layout: new reproduction spec, for criterion 1 |
| `steward/TESTING.md` | design: it documents the e2e tier |
| I-0115's file, `design/issues/summary.md` | design: `flai issue close`, for criterion 2 |

`flai touches suggest` named no path at first, since the story declared none. Seeded with these paths, its co-change list held only other issue files and steward source files that this fix leaves alone, so none was added. `docs/contributors/index.md` mentions steward's e2e only for its ports, so it is left out. The story removes or renames nothing, so no `--refs` run applies. No folder touch, and no `after`: the fix reads no other story's output.

#### Figures

- Forecast 45m: `flai forecast` gave 37m, at 169 s per unit over 34 done remediation stories times size 13. I added 8m for T-0599's runs of the steward e2e specs repeated under simulated load, at about 1.5 min a tier run. Flai's figure does not hold these. The five spec edits are mechanical, which keeps the rise small. Delivery moves by the same 8m, from flai's 2026-12-19T07:49Z.
- Cost of delay value 25 USD a week, as `flai cod` works it out from the operator's input: 10m lost per 168h cycle at 150 USD an hour. It stands unadjusted, since I-0115 has one occurrence.
