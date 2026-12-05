---
id: T-0346
type: task
nature: remediation
title: Keep's Stripe webhook answers 500 within a whole-request deadline under portcullis's 30 s, naming the step it waited on
status: done
parent: S-0075
owner: bytepunx
created: 2026-12-04T22:52:55Z
updated: 2026-12-05T20:15:00Z
transitions:
  - to: ready
    at: 2026-12-05T20:07:51Z
    by: agent-S-0075
  - to: in-progress
    at: 2026-12-05T20:07:51Z
    by: agent-S-0075
  - to: done
    at: 2026-12-05T20:15:00Z
    by: agent-S-0075
stream: S-0075
tags: [keep]
touches: [keep/src/lib/webhook-deadline.ts, keep/spec/behavior/webhook-deadline.spec.ts, keep/src/routes/webhooks.ts, keep/src/lib/build-app.ts, keep/spec/behavior/webhook-hung-call.spec.ts]
after: [T-0341]
usage:
  source: log
  seconds: 429
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 51
      output: 13766
      cache_read: 3774206
      cache_write: 65701
      cost: 1.4801
---
# T-0346 Keep's Stripe webhook answers 500 within a whole-request deadline under portcullis's 30 s, naming the step it waited on

## Work

Bound the whole Stripe webhook request, not each call. S-0061's per-call bound starts its timer when each `consequent.handle` is made, and the awaits T-0341 lists have no bound at all. So the request as a whole can run past portcullis's 30 s client timeout.

Add `keep/src/lib/webhook-deadline.ts`. It runs the webhook's work under one deadline, started when the request arrives. The default is 20 s: above the 10 s per-call bound, and under portcullis's 30 s. The work records the step it is on: signature check, `isProcessed`, each `find` or `fetch`, the Stripe call, each publish, and the record. When the deadline passes first, keep answers 500 and logs the event's id and type and the pending step, so that Stripe redelivers and the next occurrence names its cause. Like `bounded-handle.ts`, it does not cancel the abandoned work.

Wire it into the route in `keep/src/routes/webhooks.ts`. Take the deadline as an option through `keep/src/lib/build-app.ts`, as the per-call bound is taken, so that specs can shorten it. Add `keep/spec/behavior/webhook-deadline.spec.ts` for the module.

Turn T-0341's `it.fails` cases in `webhook-hung-call.spec.ts` into plain `it`. Add a check that a redelivery after a deadline answer is handled once: one `converted-to-paid` publish across both deliveries. This task waits for T-0341 because it turns those cases from failing into passing.

## Done when

- A webhook with any one await hung answers 500 within the deadline, and keep logs the pending step.
- Every case in `webhook-hung-call.spec.ts` passes as a plain `it`, the redelivery case included.
- `flai test` on the changed paths passes.

## Notes
