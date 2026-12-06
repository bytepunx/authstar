---
id: T-0348
type: task
nature: remediation
title: A keep spec reproduces I-0069, a webhook abandoned at the bound after subscription.create, and keep's chosen fix grants the plan's roles on redelivery
status: done
parent: S-0076
owner: bytepunx
created: 2026-12-04T22:53:03Z
updated: 2026-12-06T07:33:06Z
transitions:
  - to: ready
    at: 2026-12-06T07:28:36Z
    by: agent-S-0076
  - to: in-progress
    at: 2026-12-06T07:28:36Z
    by: agent-S-0076
  - to: done
    at: 2026-12-06T07:33:06Z
    by: agent-S-0076
stream: S-0076
tags: [keep, billing, testing]
touches: [keep/src/routes/webhooks.ts, keep/spec/behavior/webhook-partial-activation.spec.ts, keep/src/actors/subscription_actor.ts]
after: [T-0345]
usage:
  source: log
  seconds: 270
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 45
      output: 9293
      cache_read: 4124755
      cache_write: 83073
      cost: 1.6513
---
# T-0348 A keep spec reproduces I-0069, a webhook abandoned at the bound after subscription.create, and keep's chosen fix grants the plan's roles on redelivery

## Work

This task waits for T-0345, because it builds the fix that T-0345's thread chose. If that answer puts nothing in keep, cancel this task and give the answer as the reason.

Write `keep/spec/behavior/webhook-partial-activation.spec.ts` first, and see it fail on main. Its first `checkout.session.completed` stalls the call T-0345 named, past a short `consequentTimeoutMs`, after `subscription.create` lands. The webhook answers 500. Then redeliver the same event. Assert the redelivery answers 200, and that keep publishes `converted-to-paid` and each of the plan's `role-granted` events exactly once over both deliveries. Assert one subscription, one recorded `stripeEvent`, and a third delivery that answers `duplicate`. Use the fakes `keep/spec/behavior/webhook-hung-call.spec.ts` uses.

Then build the fix in `keep/src/routes/webhooks.ts`, and in `keep/src/lib/bounded-handle.ts` if the fix changes what an abandoned call leaves behind. Keep the rule `webhook-hung-call.spec.ts` pins: a call that does not settle by the bound answers 500. Update that spec where the chosen rule changes what it asserts.

Run keep's tests with `flai test` on the paths changed.

## Done when

- `keep/spec/behavior/webhook-partial-activation.spec.ts` fails without the fix and passes with it.
- `keep/spec/behavior/webhook-hung-call.spec.ts` and every other keep spec pass.
- A redelivery after the bound fires grants the plan's roles once, and no event is published twice.

## Notes
