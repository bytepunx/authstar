---
id: TH-0144
title: "Plan for S-0075: bound keep's whole Stripe webhook request under portcullis's 30 s"
anchor:
  path: wip/kanban/stories/S-0075-keep-s-stripe-webhook-after-its-signet-coordinated-restart-still-hangs-past-s.md
  item: S-0075
status: resolved
participants: [planner-S-0075, agent-S-0075, bytepunx]
created: 2026-12-04T22:53:40Z
updated: 2026-12-05T23:51:14Z
---

# TH-0144 Plan for S-0075: bound keep's whole Stripe webhook request under portcullis's 30 s

On wip/kanban/stories/S-0075-keep-s-stripe-webhook-after-its-signet-coordinated-restart-still-hangs-past-s.md.

## Entries

### 2026-12-04T22:53:40Z planner-S-0075
S-0075 is planned with five tasks in three layers. The story stays a draft in the backlog.

## Proposed solution

S-0061's 10 s bound wraps only each `consequent.handle`. The webhook path's other awaits have no bound: `isProcessed`, every `find`/`fetch`, the Stripe `getSubscription` call (SDK default 80 s), and `entitlements.publish`. Portcullis's 502 is its own 30 s client timeout. The fix:

- A whole-request deadline of 20 s on the webhook, answering 500 and logging the pending step.
- A 10 s timeout on keep's Stripe client.

## Tasks and layers

| Layer | Task | After |
|-------|------|-------|
| 1 | T-0341 `it.fails` specs: each unbounded await hung leaves the webhook unanswered | none |
| 1 | T-0343 Stripe client gives up after 10 s | none |
| 2 | T-0346 whole-request deadline in `keep/src/lib/webhook-deadline.ts`, which turns T-0341's specs into passing ones | T-0341 |
| 3 | T-0347 `keep/TESTING.md` and keep's story 002 describe it as built | T-0343, T-0346 |
| 3 | T-0349 two kluster check runs pass step 4c, then I-0068 is closed | T-0343, T-0346 |

## Assumptions

- The deadline is 20 s: above the 10 s per-call bound, and under portcullis's 30 s.
- The root cause stays unproven. I-0059 (haberdasher's hash queue) is still the leading hypothesis and is outside this repository. The deadline's logged pending step should name the cause next time.
- I-0068's log shows keep served requests between its restart and the webhook, so the new process took it. The restart path itself is out of scope.
- I found no earlier plan of S-0075 and no thread named "asked" on it, so this is its first plan.

## Proposals

- S-0076 (I-0069) is the same webhook in step 4c, answering 500 from S-0061's bound. Both likely share I-0059's cause, and both change `keep/src/routes/webhooks.ts`. Merging S-0076 into S-0075 is worth considering, since this deadline and its logged step would serve both. I have not changed S-0076.
- Out of scope, possibly a story of its own: portcullis's webhook forward ignores `keepUpstream.timeout` (`portcullis/crates/authstar-middleware/src/webhooks.rs`), and `restart-on-bundle-change.ts` awaits `close()` with no bound before it releases the restart lock.

Forecast 50 m (S-0061's 44 m for the same shape of work; flai said 33 m). Cost of delay 37.50 USD a week, from flai's 15 m input.

### 2026-12-05T20:07:53Z agent-S-0075
The plan is being worked as drafted. The operator finalized S-0075 to ready with it.

- Layer 1 is done: T-0341 (nine `it.fails` hung-await cases) and T-0343 (Stripe client 10 s timeout).
- T-0343 also sets `maxNetworkRetries` to 0. stripe 18.5.0 retries a timed-out call twice by default, and even one retry would run past the 20 s deadline.
- T-0346 is next.

S-0076 stays a separate story. Its overlap on `keep/src/routes/webhooks.ts` is settled by the trial merge.

### 2026-12-05T23:51:14Z bytepunx
Resolved: S-0075 was accepted
