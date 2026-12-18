---
id: T-0597
type: task
nature: remediation
title: Every steward e2e spec opens and connects through the shared helper instead of its own copy
status: done
parent: S-0143
owner: bytepunx
created: 2026-12-18T17:34:36Z
updated: 2026-12-18T20:52:52Z
transitions:
  - to: ready
    at: 2026-12-18T20:50:59Z
    by: agent-S-0143
  - to: in-progress
    at: 2026-12-18T20:50:59Z
    by: agent-S-0143
  - to: done
    at: 2026-12-18T20:52:52Z
    by: agent-S-0143
stream: S-0143
tags: [steward, testing]
touches: [steward/tests/e2e/stuck-erasure-requests.spec.ts, steward/tests/e2e/tenant-activity.spec.ts, steward/tests/e2e/tenant-stuck-erasures.spec.ts, steward/tests/e2e/operator-console.spec.ts, steward/tests/e2e/error-page.spec.ts]
after: [T-0596]
usage:
  source: log
  seconds: 113
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 20
      output: 4754
      cache_read: 1218918
      cache_write: 26124
      cost: 0.5314
---
# T-0597 Every steward e2e spec opens and connects through the shared helper instead of its own copy

## Work

Five specs repeat the connect steps, each with the same race against the client render that I-0115 hit: `goto('/connect')`, then an immediate `fill`. `stuck-erasure-requests.spec.ts`, `tenant-activity.spec.ts`, and `tenant-stuck-erasures.spec.ts` each hold a local `connectAndOpen…` function. `operator-console.spec.ts` and `error-page.spec.ts` write the steps inline.

- Replace each copy with T-0596's helpers from `steward/tests/e2e/connect.ts`. Use `connect(page, …)` where a test connects with the valid token, then go on from `/tenants` as the test does now.
- Use `openConnect(page)` where a test fills the form itself, as the invalid-token and missing acting-as tests in `operator-console.spec.ts` do, so that they also wait for the render.
- Change no assertion beyond the connect steps.

This task waits for T-0596, whose helpers it imports.

## Done when

- No spec under `steward/tests/e2e/` calls `page.goto('/connect')` itself: each one opens the page through `openConnect` or `connect`.
- Each spec still holds the tests it held before, with the same names.
- `flai test` on the five specs passes.

## Notes
