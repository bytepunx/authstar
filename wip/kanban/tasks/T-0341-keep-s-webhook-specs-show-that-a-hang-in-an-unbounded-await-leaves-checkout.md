---
id: T-0341
type: task
nature: remediation
title: Keep's webhook specs show that a hang in an unbounded await leaves checkout.session.completed unanswered
status: done
parent: S-0075
owner: bytepunx
created: 2026-12-04T22:52:41Z
updated: 2026-12-05T20:07:37Z
transitions:
  - to: ready
    at: 2026-12-05T20:03:18Z
    by: agent-S-0075
  - to: in-progress
    at: 2026-12-05T20:03:18Z
    by: agent-S-0075
  - to: done
    at: 2026-12-05T20:07:37Z
    by: agent-S-0075
stream: S-0075
tags: [keep, test]
touches: [keep/spec/behavior/webhook-hung-call.spec.ts, keep/spec/lib/fake-stripe-client.ts, keep/spec/lib/test-app.ts]
usage:
  source: log
  seconds: 258
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 35
      output: 192
      cache_read: 2169700
      cache_write: 48178
      cost: 0.8647
---
# T-0341 Keep's webhook specs show that a hang in an unbounded await leaves checkout.session.completed unanswered

## Work

Reproduce I-0068's effect in a behaviour spec, as S-0061's spec did for `stripeEvent.record`. S-0061 bounded each `consequent.handle` on keep's webhook path at 10 s (`keep/src/lib/bounded-handle.ts`). The other awaits on the path in `keep/src/routes/webhooks.ts` have no bound:

- `isProcessed`, which calls `consequent.fetch`.
- The `consequent.find` and `consequent.fetch` calls in `handleStripeEvent`.
- `client.getSubscription`, the Stripe API call. The Stripe SDK's default timeout is 80 s.
- `entitlements.publish`, the RabbitMQ publish to tower.

Portcullis gives up on keep after its own 30 s client timeout and answers 502, which is what I-0068's run saw.

Add a case to `keep/spec/behavior/webhook-hung-call.spec.ts` for each of these awaits. In each case that await never settles on the first `checkout.session.completed`, and the case expects keep to answer 500 within a short test deadline. Mark each case `it.fails` until the fix lands. Make the fakes able to hang, in `keep/spec/lib/fake-stripe-client.ts` and `keep/spec/lib/test-app.ts`.

I-0068's run (`~/.flai/serve/checks/S-0069-20261203T210907Z.log`) shows keep served requests between its restart at 21:10:33Z and the webhook at 21:10:43Z. Its write landed and tower got the role, so the hang came after the `converted-to-paid` publish. Write in the narrative which awaits that timeline leaves possible.

This task waits for none.

## Done when

- `webhook-hung-call.spec.ts` has an `it.fails` case for each unbounded await listed above, and `flai test` on the spec passes.
- The narrative names the awaits that fit I-0068's timeline.

## Notes
