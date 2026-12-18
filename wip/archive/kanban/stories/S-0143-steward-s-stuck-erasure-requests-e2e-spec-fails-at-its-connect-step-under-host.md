---
id: S-0143
type: story
nature: remediation
title: steward's stuck-erasure-requests e2e spec fails at its connect step under host load, in a close-out of a story that does not change steward
status: done
owner: bytepunx
created: 2026-12-18T17:23:30Z
updated: 2026-12-18T21:21:52Z
transitions:
  - to: ready
    at: 2026-12-18T17:37:32Z
    by: orchestrator
  - to: in-progress
    at: 2026-12-18T20:46:16Z
    by: agent-S-0143
  - to: review
    at: 2026-12-18T21:03:07Z
    by: agent-S-0143
  - to: done
    at: 2026-12-18T21:21:52Z
    by: bytepunx
tags: [steward, testing]
topics: [testing, steward, sveltekit]
touches: [steward/tests/e2e/connect.ts, steward/playwright.config.ts, steward/tests/e2e/stuck-erasure-requests.spec.ts, steward/tests/e2e/tenant-activity.spec.ts, steward/tests/e2e/tenant-stuck-erasures.spec.ts, steward/tests/e2e/operator-console.spec.ts, steward/tests/e2e/error-page.spec.ts, steward/tests/e2e/connect-under-load.spec.ts, steward/TESTING.md, design/issues/I-0115-steward-s-stuck-erasure-requests-e2e-spec-fails-at-its-connect-step-under-host.md, design/issues/summary.md, design/issues/I-0099-a-story-s-worktree-starts-with-no-node-modules-so-its-close-out-stops-at-the.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1024
  priced_by: harness
  turns:
    - day: 2026-12-18
      ceremony: 2
      hand_edits: 2
      work: 38
  subagents:
    - type: fork
      runs: 4
      calls: 20
      cost: 1.373
      last: 2026-12-18T20:57:43Z
  models:
    - model: claude-opus-5-5
      input: 156
      output: 37174
      cache_read: 9531581
      cache_write: 204282
      cost: 4.1557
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
      seconds: 146
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 57
          output: 485
          cache_read: 2213099
          cache_write: 342565
          cost: 2.7787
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
  delivery: 2026-12-19T02:52:00Z
  basis: "Its own forecast of 45m; 1st in the pull order with an in-progress limit of 2, behind S-0137."
  by: flai
  at: 2026-12-18T20:46:08Z
finalized:
  by: orchestrator
  at: 2026-12-18T17:36:58Z
---
# S-0143 steward's stuck-erasure-requests e2e spec fails at its connect step under host load, in a close-out of a story that does not change steward

## Goal

This story remediates [I-0115](../../../design/issues/I-0115-steward-s-stuck-erasure-requests-e2e-spec-fails-at-its-connect-step-under-host.md), "steward's stuck-erasure-requests e2e spec fails at its connect step under host load, in a close-out of a story that does not change steward". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0115 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0115 is closed with `flai issue close I-0115 --reason` saying what fixed it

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

### What fixed it

T-0598 found that Playwright's `fill` already waits for its field until the test times out. So the fix is the test budget in `steward/playwright.config.ts`, now 90 s, which holds `tests/e2e/connect.ts`'s 30 s render wait. That wait bounds the render and names it in a failure. `connect-under-load.spec.ts` reproduces the late render with a 3 s delay on the client bundle. It fails under the old 30 s default budget: `Expected: > 30000, Received: 30000` (T-0598's Notes).

### Repeated runs (T-0599), 2026-12-18, at 29ba51a plus T-0599's docs

| Run | Command, in `steward/` | Result |
|-----|------------------------|--------|
| Repeated in one run | `npm run test:e2e -- --repeat-each 5` | 164 passed, 11 failed in 1.0 m |
| Five runs, fresh servers each | `npx playwright test`, five times | 35 of 35 passed each, 17.0 to 18.1 s |

The 11 failures are three `operator-console.spec.ts` tests that change the fake backend's state: reactivating globex, creating a role, and granting a permission. `--repeat-each` keeps one fake backend for the whole run, so repeats 2 to 5 found that state already changed (`strict mode violation: getByText('nobody@acme.test') resolved to 2 elements`). None failed at the connect step, and `connect-under-load.spec.ts` passed all five repeats. The load was simulated with that spec's delayed client bundle. CPU throttling was not used, and the shared host was not loaded.
