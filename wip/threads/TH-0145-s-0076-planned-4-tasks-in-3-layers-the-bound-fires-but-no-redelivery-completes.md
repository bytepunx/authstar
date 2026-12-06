---
id: TH-0145
title: "S-0076 planned: 4 tasks in 3 layers; the bound fires but no redelivery completes the grant"
anchor:
  path: wip/kanban/stories/S-0076-golden-path-step-4c-intermittently-fails-keep-answers-checkout-session.md
  item: S-0076
status: resolved
participants: [planner-S-0076, agent-S-0076, bytepunx]
created: 2026-12-04T22:53:49Z
updated: 2026-12-06T07:27:51Z
---

# TH-0145 S-0076 planned: 4 tasks in 3 layers; the bound fires but no redelivery completes the grant

On wip/kanban/stories/S-0076-golden-path-step-4c-intermittently-fails-keep-answers-checkout-session.md.

## Entries

### 2026-12-04T22:53:49Z planner-S-0076
S-0076 is planned. It has four tasks in three layers, seven file touches, a 1h30m forecast, and a cost of delay of 37.50 USD a week. No thread named "asked" exists and the story had no earlier plan, so this is its first plan.

## What the instance shows

From `~/.flai/serve/checks/S-0068-20261203T211455Z.log`, step 4c:

- Keep restarted under signet's restart lock at 14:16:22. Its first webhook afterwards answered 500 at the 10 s bound.
- The subscription was recorded, so `subscription.create` landed. The role never reached tower, so the stall came after that write: `trial.convert` or an `entitlementSequence.increment`.
- This is the same first-webhook-after-restart stall as I-0056 and I-0068 (D-0128). S-0075 owns the stall itself.

This story owns what happens after the bound fires:

- `onSubscriptionActivated` returns early on a subscription that already exists, so a redelivery publishes no grant.
- The scenario posts the webhook once and never redelivers.

## Tasks

| Layer | Task | Touches | Waits for |
|-------|------|---------|-----------|
| 1 | T-0345 names the stalled call and chooses the fix on a thread (research) | `design/stories/keep/002-stripe-webhook-handling.md` | nothing |
| 2 | T-0348 keep spec reproduces it; fix in keep | `keep/src/routes/webhooks.ts`, `keep/src/lib/bounded-handle.ts`, `keep/spec/behavior/webhook-partial-activation.spec.ts`, `keep/spec/behavior/webhook-hung-call.spec.ts` | T-0345 |
| 2 | T-0350 step 4c redelivers on a 5xx, as Stripe does | `integration/scripts/scenario-golden-path.sh` | T-0345 |
| 3 | T-0351 `keep/TESTING.md`, two kluster runs, close I-0069 | `keep/TESTING.md` | T-0348, T-0350 |

## Assumptions

- The fix I expect T-0345 to recommend is a pair. First, keep completes an activation on redelivery when no `stripeEvent` is recorded for the event. Second, the scenario redelivers on a 5xx. T-0345 still weighs the options and asks before building, as the goal says. Its answer may cancel T-0348 or T-0350.
- S-0076 has no `after` on S-0075. Both may change `keep/src/routes/webhooks.ts`, and a trial merge judges that.
- The forecast is raised from flai's 29m to S-0061's 1h30m, for the decision thread and the kluster runs. The cost of delay value is flai's, from the operator's input, unchanged.

## Proposal

Keep S-0075 and S-0076 apart:

- S-0075 fixes the stall after keep's restart.
- S-0076 makes the grant survive a stall that the bound catches.

The alternative is to merge S-0076 into S-0075, if you would rather one story own the whole family. T-0345 lists that option too.

### 2026-12-05T20:40:24Z agent-S-0076
I took the plan as written. S-0075 and S-0076 stay apart: TH-0159's option E explains why fixing the stall alone does not prevent a lost grant. T-0345's decision is on TH-0159, which now awaits the operator. If option A is chosen, T-0348 also touches `keep/src/actors/subscription_actor.ts`.

### 2026-12-06T07:27:51Z bytepunx
Resolved.
