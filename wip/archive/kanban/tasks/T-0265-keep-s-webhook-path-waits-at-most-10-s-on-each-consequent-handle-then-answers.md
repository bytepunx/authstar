---
id: T-0265
type: task
nature: remediation
title: Keep's webhook path waits at most 10 s on each consequent.handle, then answers 500 naming the actor and command, so a hung call fails visibly and Stripe redelivers
status: done
parent: S-0061
owner: bytepunx
created: 2026-11-28T22:04:52Z
updated: 2026-11-29T07:15:32Z
transitions:
  - to: ready
    at: 2026-11-28T22:09:18Z
    by: agent-S-0061
  - to: in-progress
    at: 2026-11-29T07:11:02Z
    by: agent-S-0061
  - to: done
    at: 2026-11-29T07:15:32Z
    by: agent-S-0061
stream: S-0061
tags: [keep]
touches: [keep/src/lib/bounded-handle.ts, keep/spec/behavior/bounded-handle.spec.ts, keep/src/routes/webhooks.ts, keep/src/lib/consequent-sequence-provider.ts, keep/src/lib/build-app.ts, keep/spec/behavior/webhook-hung-call.spec.ts, design/stories/keep/002-stripe-webhook-handling.md]
after: [T-0263]
usage:
  source: log
  seconds: 270
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 89
      output: 20475
      cache_read: 9166924
      cache_write: 118522
      cost: 3.1094
---
# T-0265 Keep's webhook path waits at most 10 s on each consequent.handle, then answers 500 naming the actor and command, so a hung call fails visibly and Stripe redelivers

## Work

The operator chose option 1 on TH-0119. T-0263 did not reproduce the stall: the first webhook after a fresh start answered in 100–209 ms against real Postgres, and in two kluster runs. The leading hypothesis for I-0056 is I-0059: haberdasher's hash queue never settles a caller's promise when its task rejects, so a `consequent.handle()` can hang with nothing logged. The warm-up this task first planned is dropped.

- Write `keep/src/lib/bounded-handle.ts`. It calls `consequent.handle(key, command, payload)` and rejects after a timeout (default 10 s) with a named error carrying the actor type (the command's prefix) and the command, never the key or payload. The timer is cleared when the call settles, and `unref`ed. Test it in `keep/spec/behavior/bounded-handle.spec.ts`: a call that settles passes through, and one that never settles rejects at the bound with the actor and command.
- Use it for every `consequent.handle` in `keep/src/routes/webhooks.ts`, and in `keep/src/lib/consequent-sequence-provider.ts`, so a hung increment rejects and releases that scope's mutex chain rather than wedging it. The bound is a `BuildAppOptions` field in `keep/src/lib/build-app.ts` (tests shorten it), and an option of the sequence provider.
- A timed-out call fails the webhook: it answers 500, and keep logs one error naming the actor type and command (logging.md: a static msg, named fields).
- `keep/spec/behavior/webhook-hung-call.spec.ts`: a `checkout.session.completed` whose `stripeEvent.record` never settles answers 500 within the bound. Stripe's redelivery of the same event then answers 200, writes nothing twice, and publishes `entitlement.converted-to-paid` exactly once across both deliveries.
- `design/stories/keep/002-stripe-webhook-handling.md` says the webhook bounds each consequent call and answers 500 on a timeout, so that Stripe redelivers.

This task waits for T-0263, which ruled out the first-find DDL.

## Done when

- `keep/spec/behavior/bounded-handle.spec.ts` and `keep/spec/behavior/webhook-hung-call.spec.ts` pass, and the hung-call spec fails without the bound.
- Every `consequent.handle` on the webhook path, including the sequence provider's, goes through the bound.
- The keep webhook story names the bound and the 500.

## Notes
