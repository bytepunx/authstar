---
id: T-0440
type: task
nature: remediation
title: keep's validateApiKey tells a refused key from a failed call, logs Stripe's error, and the PATCH answers 502 for a failed call
status: done
parent: S-0105
owner: bytepunx
created: 2026-12-09T00:17:02Z
updated: 2026-12-16T03:01:55Z
transitions:
  - to: ready
    at: 2026-12-16T02:58:18Z
    by: agent-S-0105
  - to: in-progress
    at: 2026-12-16T02:58:18Z
    by: agent-S-0105
  - to: done
    at: 2026-12-16T03:01:55Z
    by: agent-S-0105
stream: S-0105
tags: [keep]
touches: [keep/src/lib/stripe-client.ts, keep/src/routes/stripe-config.ts, keep/spec/lib/fake-stripe-client.ts, keep/spec/behavior/stripe-client.spec.ts, keep/spec/behavior/stripe-config.spec.ts, keep/TESTING.md]
usage:
  source: log
  seconds: 217
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 20
      output: 2076
      cache_read: 2066799
      cache_write: 19193
      cost: 0.6044
---
# T-0440 keep's validateApiKey tells a refused key from a failed call, logs Stripe's error, and the PATCH answers 502 for a failed call

## Work

- In `keep/src/lib/stripe-client.ts`, change `validateApiKey` on `StripeClient` to answer an outcome, not a boolean: valid, rejected (Stripe refused the key: an authentication error, HTTP 401), or failed (any other error: timeout, connection, TLS, rate limit, 5xx). Carry Stripe's error `type`, `code`, and `statusCode` on a rejected or failed outcome.
- In `keep/src/routes/stripe-config.ts`, log a rejected or failed outcome at warn with `request.log`, giving the tenant, the outcome, and Stripe's `type`, `code`, and `statusCode`. Never log the key. Answer 400 for rejected, as today. Answer 502 for failed, with an error that says Stripe could not be reached to check the key. Store nothing in either case.
- Make the fake in `keep/spec/lib/fake-stripe-client.ts` answer the new outcome, and let a test make it answer failed.
- In `keep/spec/behavior/stripe-client.spec.ts`, the unresponsive-Stripe case now expects failed. Add a case where a local server answers 401 with Stripe's authentication error body, and expect rejected.
- In `keep/spec/behavior/stripe-config.spec.ts`, add a case where the fake answers failed: expect 502, nothing stored, and a warn log line with Stripe's fields and without the key.
- Update the stripe-config entry in `keep/TESTING.md` if the fake's seam changes.

Waits for no task: web reads only keep's status, which it already maps.

## Done when

- A PATCH whose Stripe call times out or fails to connect answers 502 and logs Stripe's error fields at warn, and a spec shows it.
- A PATCH with a key Stripe refuses answers 400 and logs at warn, and a spec shows it.
- No log line or answer holds the secret key.
- `flai test` passes on the keep paths this task changes.

## Notes
