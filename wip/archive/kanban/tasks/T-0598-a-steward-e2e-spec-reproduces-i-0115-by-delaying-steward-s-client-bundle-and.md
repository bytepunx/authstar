---
id: T-0598
type: task
nature: remediation
title: A steward e2e spec reproduces I-0115 by delaying steward's client bundle, and connects through the delay
status: done
parent: S-0143
owner: bytepunx
created: 2026-12-18T17:34:41Z
updated: 2026-12-18T20:57:18Z
transitions:
  - to: ready
    at: 2026-12-18T20:52:53Z
    by: agent-S-0143
  - to: in-progress
    at: 2026-12-18T20:52:53Z
    by: agent-S-0143
  - to: done
    at: 2026-12-18T20:57:18Z
    by: agent-S-0143
stream: S-0143
tags: [steward, testing]
touches: [steward/tests/e2e/connect-under-load.spec.ts]
after: [T-0596]
usage:
  source: log
  seconds: 265
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 41
      output: 9887
      cache_read: 2535062
      cache_write: 54332
      cost: 1.1053
---
# T-0598 A steward e2e spec reproduces I-0115 by delaying steward's client bundle, and connects through the delay

## Work

The story's first criterion asks for a test that reproduces the cause. A loaded host renders the Connect form late, and the reproduction can do the same on demand, without loading the shared host.

- Add `steward/tests/e2e/connect-under-load.spec.ts`. With `page.route`, delay the responses for steward's client bundle (`/_app/immutable/**`), so that the form renders well after the `load` event that `page.goto` returns on.
- Show that the delay reproduces I-0115: right after `goto`, a `fill` of the bearer token field with a short timeout does not find the field.
- Show that the fix holds: T-0596's `connect` still lands on `/tenants` through the same delay.
- Keep the delay a few seconds, so that the spec adds little to the steward tier.

This task waits for T-0596, whose helper it uses. It runs alongside T-0597: the two share no file.

## Done when

- The spec passes with `flai test steward/tests/e2e/connect-under-load.spec.ts`.
- Its Notes record that it fails with the render wait removed from `openConnect`, so it does catch the race.

## Notes

- The second Done when does not hold as written. With both render waits removed from `openConnect`, the spec still passed (3.8 s and 10.1 s): Playwright's `fill` already waits for its field until the test's own timeout runs out.
- So the fix for I-0115 is the test budget in `steward/playwright.config.ts` (90 s) being larger than the render wait. The render wait in `connect.ts` bounds the wait and names the render in the failure.
- The spec's second test asserts `test.info().timeout > CONNECT_RENDER_TIMEOUT`. Run with the old default budget, `npx playwright test tests/e2e/connect-under-load.spec.ts --timeout 30000`, it fails: `Expected: > 30000, Received: 30000`. That is the check that catches the fix being reverted.
- The first test reproduces the cause: a `fill` straight after `goto`, under the 3 s bundle delay, times out at 500 ms.
- `flai test` on the spec passed twice (steward tier, 54.7 s and 48.2 s).
