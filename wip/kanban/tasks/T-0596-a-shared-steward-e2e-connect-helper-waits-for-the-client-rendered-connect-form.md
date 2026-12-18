---
id: T-0596
type: task
nature: remediation
title: A shared steward e2e connect helper waits for the client-rendered Connect form, inside a test timeout sized for host load
status: done
parent: S-0143
owner: bytepunx
created: 2026-12-18T17:34:28Z
updated: 2026-12-18T20:50:50Z
transitions:
  - to: ready
    at: 2026-12-18T20:49:02Z
    by: agent-S-0143
  - to: in-progress
    at: 2026-12-18T20:49:02Z
    by: agent-S-0143
  - to: done
    at: 2026-12-18T20:50:50Z
    by: agent-S-0143
stream: S-0143
tags: [steward, testing]
touches: [steward/tests/e2e/connect.ts, steward/playwright.config.ts]
usage:
  source: log
  seconds: 108
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 14
      output: 3288
      cache_read: 843156
      cache_write: 18071
      cost: 0.3676
---
# T-0596 A shared steward e2e connect helper waits for the client-rendered Connect form, inside a test timeout sized for host load

## Work

Steward renders on the client only: `steward/src/routes/+layout.ts` sets `ssr = false`, so the form on `/connect` exists only once the client bundle has loaded and rendered. `page.goto` returns on the `load` event, before that render. In S-0132's close-out at 1a85a17, the first `fill` of the bearer token field (`stuck-erasure-requests.spec.ts:13:50`) waited for an input that had not rendered yet, until the 30 s default test timeout ran out. The close-out kept only the tail of the error.

- Add `steward/tests/e2e/connect.ts`, exporting two helpers:
  - `openConnect(page)` goes to `/connect` and waits for the `Connect` heading to be visible. It gives that wait its own timeout and a message that names the client render, so a failure under load says what it waited for.
  - `connect(page, { token, actor })` calls `openConnect`, fills both fields, clicks `Connect`, and expects the URL to end in `/tenants`.
- In `steward/playwright.config.ts`, set the per-test `timeout` and `expect.timeout` so the render wait fits inside the test's budget on a loaded host. Write the figures and the reason in a comment that cites I-0115.
- Keep `retries: 0`: a retry would hide the next flake instead of showing it.

This task waits for no other: the specs and the reproduction build on it.

## Done when

- `steward/tests/e2e/connect.ts` exports `openConnect` and `connect`, and steward's typecheck passes.
- `steward/playwright.config.ts` sets the test and expect timeouts, with a comment that gives the reason and cites I-0115.
- `flai test steward/tests/e2e/connect.ts steward/playwright.config.ts` passes.

## Notes
