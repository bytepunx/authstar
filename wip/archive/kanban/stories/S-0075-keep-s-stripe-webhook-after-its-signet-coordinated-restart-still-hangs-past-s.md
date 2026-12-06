---
id: S-0075
type: story
nature: remediation
title: Keep's Stripe webhook after its signet-coordinated restart still hangs past S-0061's 10 s bound, so portcullis answers 502 and golden-path step 4c fails
status: done
owner: bytepunx
created: 2026-12-03T21:27:14Z
updated: 2026-12-05T23:51:14Z
transitions:
  - to: ready
    at: 2026-12-05T19:36:35Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-05T20:02:46Z
    by: agent-S-0075
  - to: review
    at: 2026-12-05T20:37:36Z
    by: agent-S-0075
  - to: done
    at: 2026-12-05T23:51:14Z
    by: bytepunx
tags: [keep, kluster]
touches: [keep/src/routes/webhooks.ts, keep/src/lib/webhook-deadline.ts, keep/spec/behavior/webhook-deadline.spec.ts, keep/spec/behavior/webhook-hung-call.spec.ts, keep/spec/lib/fake-stripe-client.ts, keep/spec/lib/test-app.ts, keep/src/lib/build-app.ts, keep/src/lib/stripe-client.ts, keep/spec/behavior/stripe-client.spec.ts, keep/TESTING.md, design/stories/keep/002-stripe-webhook-handling.md, design/issues/I-0068-keep-s-stripe-webhook-after-its-signet-coordinated-restart-still-hangs-past-s.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 2103
  priced_by: harness
  turns:
    - day: 2026-12-05
      ceremony: 2
      work: 59
  models:
    - model: claude-opus-5-5
      input: 256
      output: 69603
      cache_read: 19083331
      cache_write: 332201
      cost: 7.4839
  strategic:
    - kind: planner
      seconds: 37
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 44
          output: 4615
          cache_read: 2626860
          cache_write: 37912
          cost: 1.2051
    - kind: orchestrator
      seconds: 91
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 67
          output: 428
          cache_read: 1990732
          cache_write: 264240
          cost: 2.4052
cost_of_delay:
  inputs:
    time_lost_per_cycle: 15m
    by: flai
    at: 2026-12-03T21:27:14Z
  value: 37.5
  by: planner-S-0075
  at: 2026-12-04T22:53:25Z
forecast:
  duration: 50m
  delivery: 2026-12-06T07:15:00Z
  basis: "Its own forecast of 50m; 3rd in the pull order with an in-progress limit of 2, behind S-0072 and S-0074."
  by: flai
  at: 2026-12-05T19:35:55Z
finalized:
  by: bytepunx
  at: 2026-12-05T19:36:24Z
---
# S-0075 Keep's Stripe webhook after its signet-coordinated restart still hangs past S-0061's 10 s bound, so portcullis answers 502 and golden-path step 4c fails

## Goal

This story remediates [I-0068](../../../design/issues/I-0068-keep-s-stripe-webhook-after-its-signet-coordinated-restart-still-hangs-past-s.md), "Keep's Stripe webhook after its signet-coordinated restart still hangs past S-0061's 10 s bound, so portcullis answers 502 and golden-path step 4c fails". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0068 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0068 is closed with `flai issue close I-0068 --reason` saying what fixed it

## Tasks
- T-0341 Keep's webhook specs show that a hang in an unbounded await leaves checkout.session.completed unanswered
- T-0343 Keep's Stripe client gives up on a Stripe API call after 10 s instead of the SDK's 80 s
- T-0346 Keep's Stripe webhook answers 500 within a whole-request deadline under portcullis's 30 s, naming the step it waited on
- T-0347 keep/TESTING.md and keep's story 002 describe the webhook's whole-request deadline and the Stripe client's timeout
- T-0349 Golden-path step 4c passes on a fresh kluster deploy of S-0075 and its rerun, then I-0068 is closed

## Notes

Cost of delay inputs set by flai from I-0068. time_lost_per_cycle 15m: 15m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-03T21:13:25Z, 0 days before this story; under one cycle counts as one).

### Planning

Proposed solution, from I-0068's instance and the code:

- S-0061's bound wraps only `consequent.handle`, per call, in `keep/src/lib/bounded-handle.ts`. The other awaits on the webhook path in `keep/src/routes/webhooks.ts` have no bound: `isProcessed`, each `consequent.find` and `fetch`, the Stripe `getSubscription` call (the SDK's default timeout is 80 s, `keep/src/lib/stripe-client.ts`), and `entitlements.publish`.
- Portcullis's 502 is its own 30 s reqwest client timeout (`portcullis/crates/authstar-proxy/src/main.rs`), not an answer from keep.
- I-0068's checks log shows keep served requests between its restart, at 21:10:33Z, and the webhook, at 21:10:43Z. The write landed and tower got the role. So the new process took the request, and the hang came after the `converted-to-paid` publish, as in I-0056.
- The fix bounds the whole request at 20 s, which is above the 10 s per-call bound and under portcullis's 30 s. It logs the pending step when the deadline passes, so that Stripe redelivers and the next occurrence names its cause. It also gives keep's Stripe client a 10 s timeout.
- The root cause stays unproven. I-0059, haberdasher's hash queue, is still the leading hypothesis, and its fix is outside this repository.

Touches, and where each came from:

| Touch | Source |
|-------|--------|
| `keep/src/routes/webhooks.ts` | layout: the webhook route, where the unbounded awaits are |
| `keep/src/lib/webhook-deadline.ts`, `keep/spec/behavior/webhook-deadline.spec.ts` | design: the new deadline module and its spec (T-0346) |
| `keep/spec/behavior/webhook-hung-call.spec.ts` | layout: S-0061's spec, extended with a case per unbounded await |
| `keep/spec/lib/fake-stripe-client.ts`, `keep/spec/lib/test-app.ts` | co-change (22%, 17%): the fakes that must be able to hang |
| `keep/src/lib/build-app.ts` | co-change (33%): it takes the deadline as an option |
| `keep/src/lib/stripe-client.ts`, `keep/spec/behavior/stripe-client.spec.ts` | layout: the Stripe client's timeout and a new spec |
| `keep/TESTING.md`, `design/stories/keep/002-stripe-webhook-handling.md` | co-change (28%, 11%) and design: the as-built description |
| `design/issues/I-0068-…md`, `design/issues/summary.md` | criterion 2: `flai issue close` writes them |

All touches are files. None is a folder.

No `after`: the story reads nothing an open story writes. S-0076 (I-0069, keep's webhook answering 500 from S-0061's bound) shares step 4c and `keep/src/routes/webhooks.ts`. A trial merge judges that overlap, so it is not an `after`.

Figures:

- Forecast: `flai forecast` gave 33 m, from size 15 (2 criteria, 13 touches). Raised to 50 m, because S-0061 did the same shape of work in 44 m of agent time (2657 s): specs of a hung call, a bound, and two kluster check runs. Delivery moves by the 17 m added.
- Cost of delay: 37.50 USD a week, as `flai cod` works it out from flai's input of 15 m lost per 168 h cycle at 150 USD an hour. It stands as computed.

Layers: T-0341 and T-0343 first, together. T-0346 next, after T-0341. Then T-0347 and T-0349 together, after T-0343 and T-0346.
