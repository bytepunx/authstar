---
id: T-0345
type: task
nature: research
title: Name the call I-0069's webhook stalled on and choose how a grant lost to the bound is completed, proposed on a thread before building
status: done
parent: S-0076
owner: bytepunx
created: 2026-12-04T22:52:53Z
updated: 2026-12-06T07:28:30Z
transitions:
  - to: ready
    at: 2026-12-05T20:39:45Z
    by: agent-S-0076
  - to: in-progress
    at: 2026-12-05T20:39:45Z
    by: agent-S-0076
  - to: done
    at: 2026-12-06T07:28:30Z
    by: agent-S-0076
stream: S-0076
tags: [keep, billing]
touches: [design/stories/keep/002-stripe-webhook-handling.md]
usage:
  source: log
  seconds: 94
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 28
      output: 5697
      cache_read: 2528602
      cache_write: 50926
      cost: 1.0123
---
# T-0345 Name the call I-0069's webhook stalled on and choose how a grant lost to the bound is completed, proposed on a thread before building

## Work

S-0076's goal says I-0069 recommends no fix, so propose one before building it. This task waits for nothing.

Read I-0069's instance and its check log, `~/.flai/serve/checks/S-0068-20261203T211455Z.log`, step 4c. Keep restarted under signet's restart lock. Its first webhook afterwards answered 500 at the 10 s bound. The subscription was recorded, and tower never got the role. Read `onSubscriptionActivated` and `handle()` in `keep/src/routes/webhooks.ts`, `keep/src/lib/bounded-handle.ts`, `keep/src/lib/consequent-sequence-provider.ts`, and haberdasher's `looper` in `keep/node_modules/haberdasher/dist/hashqueue.js`. Read D-0128 and I-0068, which S-0075 remediates.

Name the call that stalled: `trial.convert`, the `entitlementSequence.increment` for `converted-to-paid`, or one for a role. Name it from the code and the log, or reproduce it in a keep spec if the log does not settle it. The stall itself, the first webhook after keep's restart, is S-0075's. This story owns what happens after the bound fires.

Weigh at least these options:

- Keep completes an activation on redelivery. `onSubscriptionActivated` returns early when the subscription already exists, so a redelivered event publishes nothing. Instead, when no `stripeEvent` is recorded for the event, it publishes the grants the first delivery did not. Check how tower handles a `role-granted` or `converted-to-paid` it has already applied, and what a sequence gap does (ADR-0031).
- The golden-path scenario redelivers `checkout.session.completed` on a 5xx, as Stripe does, and logs the first answer. It passes only when a redelivery answers 200 and tower holds the role.
- Free haberdasher's lane when a call is abandoned, or pin a haberdasher that rejects the deferred (I-0059). The fix is upstream.
- Merge this story into S-0075, if the stall's fix alone would make the lost grant impossible.

Choose one, or a pair. Say why on a thread on S-0076, recommended answer first, and wait for the answer before building it. Record the chosen redelivery rule in `design/stories/keep/002-stripe-webhook-handling.md`, where that document states keep's redelivery behaviour.

## Done when

- A thread on S-0076 names the call that stalled and the evidence for it, and proposes the fix with the options weighed and why each was or was not taken.
- The thread has the operator's answer.
- `design/stories/keep/002-stripe-webhook-handling.md` states the chosen redelivery rule.

## Notes
