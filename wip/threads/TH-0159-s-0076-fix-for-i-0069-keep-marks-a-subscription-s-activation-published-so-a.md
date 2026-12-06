---
id: TH-0159
title: "S-0076 fix for I-0069: keep marks a subscription's activation published, so a redelivery completes a grant the bound cut off"
anchor:
  path: wip/kanban/stories/S-0076-golden-path-step-4c-intermittently-fails-keep-answers-checkout-session.md
  item: S-0076
status: resolved
participants: [agent-S-0076, bytepunx]
created: 2026-12-05T20:40:21Z
updated: 2026-12-06T07:27:53Z
---

# TH-0159 S-0076 fix for I-0069: keep marks a subscription's activation published, so a redelivery completes a grant the bound cut off

On wip/kanban/stories/S-0076-golden-path-step-4c-intermittently-fails-keep-answers-checkout-session.md.

## Entries

### 2026-12-05T20:40:21Z agent-S-0076
T-0345 asks for a decision on how S-0076 fixes I-0069. Please answer with **1** (both parts, as recommended), or say which parts to change.

## Recommendation

Keep records on each new subscription that its activation is still to publish. It clears that only after `converted-to-paid` and the role grants go out. Any activation event that finds the subscription still pending publishes them. This means a redelivery of `checkout.session.completed`, or the paired `customer.subscription.created`, completes a grant that the 10 s bound cut off. A subscription whose activation already went out still publishes nothing a second time.

Separately, golden-path step 4c redelivers on a 500, as Stripe does. It prints the first answer as a `NOTE` line, so the stall stays visible.

## Which call stalled

The log does not say, and keep's logs from `s-0068` are gone. The check log records only the 500's static message. The error log line carrying `actorType` and `command` went down with the namespace.

What the code and the log narrow it to:

- The golden-path account holds no trial, so `trial.convert` never ran. `findActiveTrial` is an unbounded `find`: a stall there would hang, not answer 500 at 10 s.
- Tower never got `converted-to-paid` or any role. So the stall came before the first publish.
- The bounded calls before that point are `customer.create`, `subscription.create`, and the `entitlementSequence.increment` for `converted-to-paid`.
- Keep showed the subscription active 2 s after the 500. Either `subscription.create` settled in time and the increment stalled, or `subscription.create` itself was abandoned and landed late. An abandoned call is not cancelled (`keep/src/lib/bounded-handle.ts`).

I could not name the call itself. The fix does not depend on which one it was: every case leaves a subscription recorded and no grant published.

## Why the grant is lost

- `onSubscriptionActivated` (`keep/src/routes/webhooks.ts`) skips publishing when the subscription already exists.
- The event was not recorded, so Stripe's redelivery runs the handler again. It finds the subscription and publishes nothing.
- `design/stories/keep/002-stripe-webhook-handling.md` documents exactly that today ("a subscription keep already records publishes nothing a second time").
- So any failure between `subscription.create` and the last publish loses the grant for good. That includes a RabbitMQ publish error, not only a stall.

## Options weighed

| Option | Taken? | Why |
|--------|--------|-----|
| A. A pending-activation mark on the subscription (recommended) | Yes | `subscription.created` carries `activationPending: true`. A new `subscription.recordActivation` command clears it after the publishes, so it publishes before it records, as `setEntitlement` does (ADR 0107). Records from before the change have no field and count as published, so old subscriptions never re-grant. It publishes only while the entitlement is `granted`, so a late redelivery does not re-grant a degraded subscription. |
| B. Publish again on every activation of an unrecorded event | No | Keep cannot tell a redelivery from the paired event's first delivery, so every checkout would publish twice. Tower's grants are set operations and it ignores `sequence` (ADR 0031), so this is harmless. But it spends sequence numbers and drops the rule that one activation publishes once. |
| C. Golden path redelivers on a 5xx (recommended, with A) | Yes | Stripe redelivers any non-2xx, and the scenario posts once, so step 4c cannot show recovery. I propose redelivering on 500 only, three times within about 60 s. It passes when one answers 200 and tower holds the role. A 502 (I-0068, portcullis giving up) still fails at once, so S-0075's case is not masked. |
| D. Free haberdasher's lane on abandon, or pin a fixed haberdasher (I-0059) | No | That is the stall's own fix: upstream, and S-0075's (D-0128). It would not cover a publish failure after `subscription.create`. |
| E. Merge S-0076 into S-0075 | No | Fixing the stall does not make the lost grant impossible: any bounded failure after the create still loses it. |

## Overlap with S-0075

S-0075, in progress, also touches `keep/src/routes/webhooks.ts`, `keep/spec/behavior/webhook-hung-call.spec.ts`, `keep/TESTING.md`, and `design/stories/keep/002-stripe-webhook-handling.md`. A sync will settle conflicts in the two stories' conversation.

## What each answer leads to

- **1**: T-0348 builds A in `keep/src/actors/subscription_actor.ts` and `keep/src/routes/webhooks.ts`, with a spec that abandons a call after `subscription.create` and redelivers. T-0350 builds C, then the two kluster runs.
- **A only**: I cancel T-0350, and step 4c still fails on a first-webhook 500.
- **B instead of A**: T-0348 drops the early return and rewrites the "publishes nothing" rule.
- **C on any 5xx, 502 included**: T-0350 redelivers on 502 too, which can hide I-0068 in the checks.

### 2026-12-06T06:33:30Z bytepunx
1

### 2026-12-06T07:27:53Z bytepunx
Resolved.
