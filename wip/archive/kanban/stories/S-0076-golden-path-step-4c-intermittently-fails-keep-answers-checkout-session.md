---
id: S-0076
type: story
nature: remediation
title: "Golden-path step 4c intermittently fails: keep answers checkout.session.completed with 500 \"consequent call timed out and was abandoned\", and tower never gets the plan role"
status: done
owner: bytepunx
created: 2026-12-03T22:12:29Z
updated: 2026-12-06T08:08:01Z
transitions:
  - to: ready
    at: 2026-12-05T19:36:37Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-05T20:36:30Z
    by: agent-S-0076
  - to: review
    at: 2026-12-06T08:00:08Z
    by: agent-S-0076
  - to: done
    at: 2026-12-06T08:08:01Z
    by: bytepunx
blocked:
  - from: 2026-12-05T20:40:47Z
    until: 2026-12-06T07:27:52Z
    reason: awaiting the operator on TH-0145
tags: [keep, integration]
topics: [keep, billing, node, testing, kluster, integration, docs]
touches: [keep/src/routes/webhooks.ts, keep/spec/behavior/webhook-partial-activation.spec.ts, keep/TESTING.md, design/stories/keep/002-stripe-webhook-handling.md, integration/scripts/scenario-golden-path.sh, keep/src/actors/subscription_actor.ts, design/issues/I-0069-golden-path-step-4c-intermittently-fails-keep-answers-checkout-session.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 2195
  priced_by: harness
  turns:
    - day: 2026-12-05
      ceremony: 2
      work: 20
    - day: 2026-12-06
      ceremony: 3
      work: 53
  models:
    - model: claude-opus-5-5
      input: 226
      output: 46580
      cache_read: 20674056
      cache_write: 416376
      cost: 8.2766
  strategic:
    - kind: planner
      seconds: 9
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 5
          output: 838
          cache_read: 277149
          cache_write: 4425
          cost: 0.1352
    - kind: orchestrator
      seconds: 72
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 52
          output: 416
          cache_read: 1552650
          cache_write: 244320
          cost: 1.9166
cost_of_delay:
  inputs:
    time_lost_per_cycle: 15m
    by: flai
    at: 2026-12-03T22:12:29Z
  value: 37.5
  by: planner-S-0076
  at: 2026-12-04T22:52:34Z
forecast:
  duration: 1h30m
  delivery: 2026-12-06T17:47:00Z
  basis: "Its own forecast of 1h30m; 1st in the pull order with an in-progress limit of 2, behind S-0074 and S-0075."
  by: flai
  at: 2026-12-05T20:09:32Z
finalized:
  by: bytepunx
  at: 2026-12-05T19:36:26Z
---
# S-0076 Golden-path step 4c intermittently fails: keep answers checkout.session.completed with 500 "consequent call timed out and was abandoned", and tower never gets the plan role

## Goal

This story remediates [I-0069](../../../design/issues/I-0069-golden-path-step-4c-intermittently-fails-keep-answers-checkout-session.md), "Golden-path step 4c intermittently fails: keep answers checkout.session.completed with 500 "consequent call timed out and was abandoned", and tower never gets the plan role". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0069 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0069 is closed with `flai issue close I-0069 --reason` saying what fixed it

## Tasks
- T-0345 Name the call I-0069's webhook stalled on and choose how a grant lost to the bound is completed, proposed on a thread before building
- T-0348 A keep spec reproduces I-0069, a webhook abandoned at the bound after subscription.create, and keep's chosen fix grants the plan's roles on redelivery
- T-0350 Golden-path step 4c redelivers checkout.session.completed on a 5xx as Stripe does, and fails only when no redelivery grants tower the role
- T-0351 keep/TESTING.md names the new specs, golden-path step 4c passes on a fresh kluster deploy of S-0076 and its rerun, and I-0069 is closed

## Notes

Cost of delay inputs set by flai from I-0069. time_lost_per_cycle 15m: 15m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-03T21:28:12Z, 0 days before this story; under one cycle counts as one).

### Planning

What the instance shows (`~/.flai/serve/checks/S-0068-20261203T211455Z.log`, lines 31 to 42): keep restarted under signet's restart lock at 14:16:22, after step 4c set its Stripe key. The first webhook after it, at about 14:16:36, answered 500 at 14:16:46, so S-0061's 10 s bound fired (`keep/src/lib/bounded-handle.ts`). Keep then answered the subscription active, so `subscription.create` had landed. Tower never got the role, so the call that stalled came after that write and before `publishRoleEvents`: `trial.convert` or an `entitlementSequence.increment`. This is the same first-webhook-after-restart stall as I-0056 and I-0068 (D-0128). S-0075 owns the stall itself, the case where it outlasts the bound and portcullis answers 502.

What this story adds to the stall: once the bound fires after `subscription.create`, nothing completes the grant.

- `onSubscriptionActivated` in `keep/src/routes/webhooks.ts` returns early when the subscription already exists, so Stripe's redelivery publishes no `converted-to-paid` and no `role-granted`.
- The golden-path scenario posts the webhook once and never redelivers, so step 4c cannot show whether a redelivery would recover (`integration/scripts/scenario-golden-path.sh`, the `deliver_stripe_event` call in step 4c).
- An abandoned call is not cancelled. If its task never settles, haberdasher's lane stays stuck, and later commands hashed to it time out too (`keep/node_modules/haberdasher/dist/hashqueue.js`, `looper`).

Touches, and where each came from (`flai touches suggest` had nothing to start from, since the story declared none):

| Touch | Source | Why |
|-------|--------|-----|
| `keep/src/routes/webhooks.ts` | design, layout | The activation path, its early return on a known subscription, and `handle()` |
| `keep/src/lib/bounded-handle.ts` | layout | The bound and the abandon semantics |
| `keep/spec/behavior/webhook-partial-activation.spec.ts` | layout | A new spec: a webhook abandoned after `subscription.create`, then redelivered |
| `keep/spec/behavior/webhook-hung-call.spec.ts` | co-change | S-0061's spec of the bound, which the new rule may change |
| `keep/TESTING.md` | co-change | Lists keep's specs; it lacks `webhook-hung-call` today |
| `design/stories/keep/002-stripe-webhook-handling.md` | design | States keep's redelivery rule, which the fix changes |
| `integration/scripts/scenario-golden-path.sh` | layout | Step 4c's single delivery, if the scenario redelivers on a 5xx as Stripe does |

No folder touches. No `after`: S-0076 reads nothing S-0075 writes. The two stories may touch `keep/src/routes/webhooks.ts` together, and a trial merge judges that. The tags and topics `integration` and `docs` come from T-0350 and T-0351.

Tasks and layers:

| Layer | Task | Waits for |
|-------|------|-----------|
| 1 | T-0345 names the stalled call and chooses the fix on a thread | nothing |
| 2 | T-0348 keep spec and fix | T-0345's answer |
| 2 | T-0350 the scenario redelivers on a 5xx | T-0345's answer |
| 3 | T-0351 `keep/TESTING.md`, two kluster runs, close I-0069 | T-0348, T-0350 |

T-0348 and T-0350 share no path, so they run together. T-0345's answer may cancel either one.

Figures:

- Forecast: 1h30m, delivery 2026-12-05T08:15Z. flai gave 6m from size 2 with no touches, and 29m once the 7 touches were written (median over 9 remediation stories). I raised it because the work holds a decision thread, a keep fix with a behaviour spec, and two kluster deploy-and-check runs of about 5 to 10 min each. S-0061, the nearest done story (same path, same shape), had a 1h30m forecast and took 44m of agent work. Delivery is flai's 2026-12-05T07:15Z, 4th in the pull order, plus the added hour.
- Cost of delay: 37.50 USD a week, flai's value from the operator's input of 15m lost per 168h cycle at 150 USD an hour. It stands, though I-0056, I-0068, and I-0069 are one family that cost three step 4c failures in a week, because the inputs are the operator's.
