---
id: S-0105
type: story
nature: remediation
title: Keep's Stripe key validation swallows Stripe's error and logs nothing, so a 400 at golden-path step 4c cannot say whether Stripe refused the key or the call failed
status: ready
owner: bytepunx
created: 2026-12-08T00:01:32Z
updated: 2026-12-16T02:39:02Z
transitions:
  - to: ready
    at: 2026-12-16T02:39:02Z
    by: bytepunx
tags: [keep, web]
topics: [logging, billing]
touches: [keep/src/lib/stripe-client.ts, keep/src/routes/stripe-config.ts, keep/spec/lib/fake-stripe-client.ts, keep/spec/behavior/stripe-client.spec.ts, keep/spec/behavior/stripe-config.spec.ts, keep/TESTING.md, web/src/routes/(admin)/billing/stripe-config/+page.server.ts, web/spec/behavior/billing-stripe-config.spec.ts, docs/operators/index.md, design/issues/I-0085-keep-s-stripe-key-validation-swallows-stripe-s-error-and-logs-nothing-so-a-400.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: sum
  seconds: 0
  models: []
  strategic:
    - kind: planner
      seconds: 69
      estimated: true
      models:
        - model: claude-haiku-5-5
          input: 8
          output: 18
          cache_read: 331219
          cache_write: 13172
          cost: 0.0186
        - model: claude-opus-5-5
          input: 175
          output: 8918
          cache_read: 8158800
          cache_write: 140729
          cost: 3.712
    - kind: orchestrator
      seconds: 12
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 7
          output: 35
          cache_read: 254072
          cache_write: 28493
          cost: 0.302
cost_of_delay:
  inputs:
    time_lost_per_cycle: 20m
    by: flai
    at: 2026-12-08T00:01:32Z
  value: 50
  by: planner-S-0105
  at: 2026-12-09T00:16:42Z
forecast:
  duration: 2h
  delivery: 2026-12-16T11:43:00Z
  basis: "Its own forecast of 2h; 3rd in the pull order with an in-progress limit of 2, behind S-0117, S-0102 and S-0104."
  by: flai
  at: 2026-12-16T02:23:17Z
finalized:
  by: bytepunx
  at: 2026-12-09T05:17:43Z
---
# S-0105 Keep's Stripe key validation swallows Stripe's error and logs nothing, so a 400 at golden-path step 4c cannot say whether Stripe refused the key or the call failed

## Goal

This story remediates [I-0085](../../../design/issues/I-0085-keep-s-stripe-key-validation-swallows-stripe-s-error-and-logs-nothing-so-a-400.md), "Keep's Stripe key validation swallows Stripe's error and logs nothing, so a 400 at golden-path step 4c cannot say whether Stripe refused the key or the call failed". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0085 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0085 is closed with `flai issue close I-0085 --reason` saying what fixed it

## Tasks
- T-0440 keep's validateApiKey tells a refused key from a failed call, logs Stripe's error, and the PATCH answers 502 for a failed call
- T-0442 web's billing settings form says keep could not reach Stripe when keep answers 5xx, not that keep rejected the key
- T-0444 The operators guide documents stripe-config's 400 and 502 and keep's warn line, and I-0085 is closed

## Notes

Cost of delay inputs set by flai from I-0085. time_lost_per_cycle 20m: 20m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-07T23:26:58Z, 0 days before this story; under one cycle counts as one).

### Planning

Proposed fix, from I-0085's two instances (S-0097's 400 with nothing in keep's log; S-0096's 400 during a transient TLS failure to api.stripe.com):

- keep's `validateApiKey` stops answering a boolean. It answers whether Stripe refused the key (an authentication error, HTTP 401) or the call failed some other way (timeout, connection, TLS, 429, 5xx). It logs Stripe's error `type`, `code`, and `statusCode` at warn, and never the key.
- keep's `PATCH /tenants/{tenantSlug}/stripe-config` answers 400 only when Stripe refused the key. When the call failed, it answers 502 and stores nothing.
- web's billing settings form tells a refused key apart from keep failing to reach Stripe. Today it answers 502 for a keep 5xx but still says "keep rejected this key".

Touches, where each came from:

| Touch | Source |
|-------|--------|
| `keep/src/lib/stripe-client.ts` | design: I-0085 names `validateApiKey` here |
| `keep/src/routes/stripe-config.ts` | layout: the only caller of `validateApiKey`, which answers the 400 |
| `keep/spec/lib/fake-stripe-client.ts` | co-change (40%): the fake implements `validateApiKey` |
| `keep/spec/behavior/stripe-client.spec.ts` | layout: holds the unresponsive-Stripe case of `validateApiKey` |
| `keep/spec/behavior/stripe-config.spec.ts` | co-change (30%): asserts the PATCH's 400 on a bad key |
| `keep/TESTING.md` | co-change (40%): documents the stripe-config seam and the fake |
| `web/src/routes/(admin)/billing/stripe-config/+page.server.ts` | layout: writes "keep rejected this key" for a 5xx too |
| `web/spec/behavior/billing-stripe-config.spec.ts` | layout: asserts the set action's 502 |
| `docs/operators/index.md` | design: documents keep's `stripe-config` PATCH and its answers |
| `design/issues/I-0085-…md` | criterion 2: `flai issue close` writes it |

`flai touches suggest` listed `keep/src/lib/build-app.ts`, `keep/src/routes/webhooks.ts`, and other keep routes at 20–40%. They co-changed through wider commits, and nothing in this fix reaches them, so they are left out. `keep/spec/live/stripe-live.spec.ts` already asserts a 400 for a real 401 from Stripe, which stays true, so it is left out too. No folder touch.

Figures:

- Forecast: 2h, adjusted from flai's 6m. flai's figure is 153 s per unit of size times size 2, which counts the two criteria and no touches. The work is three tasks across two services and a guide, and kluster deploy and checks apply to this story before review. Delivery is moved from 02:53Z to 05:00Z to match, keeping flai's place in the pull order (fourth).
- Cost of delay: 50 USD a week, as `flai cod` works it out from the 20m input (20m a cycle at 150 USD an hour). It stands. I-0085 now records two occurrences, 13m in all, against the input's one. The input belongs to the operator, so it stays as written.
- No `after`: nothing this story builds on is written by another open story.
