---
id: S-0105
type: story
nature: remediation
title: Keep's Stripe key validation swallows Stripe's error and logs nothing, so a 400 at golden-path step 4c cannot say whether Stripe refused the key or the call failed
status: done
owner: bytepunx
created: 2026-12-08T00:01:32Z
updated: 2026-12-16T06:12:47Z
transitions:
  - to: ready
    at: 2026-12-16T02:39:02Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-16T02:57:46Z
    by: agent-S-0105
  - to: review
    at: 2026-12-16T05:21:01Z
    by: agent-S-0105
  - to: in-progress
    at: 2026-12-16T05:51:32Z
    by: flai
  - to: review
    at: 2026-12-16T06:09:34Z
    by: agent-S-0105
  - to: done
    at: 2026-12-16T06:12:47Z
    by: bytepunx
tags: [keep, web]
topics: [logging, billing]
touches: [keep/src/lib/stripe-client.ts, keep/src/routes/stripe-config.ts, keep/spec/lib/fake-stripe-client.ts, keep/spec/behavior/stripe-client.spec.ts, keep/spec/behavior/stripe-config.spec.ts, keep/TESTING.md, web/src/routes/(admin)/billing/stripe-config/+page.server.ts, web/spec/behavior/billing-stripe-config.spec.ts, docs/operators/index.md, design/issues/I-0085-keep-s-stripe-key-validation-swallows-stripe-s-error-and-logs-nothing-so-a-400.md, design/issues/I-0099-a-story-s-worktree-starts-with-no-node-modules-so-its-close-out-stops-at-the.md, design/issues/summary.md, design/issues/I-0102-flai-check-finds-roles-baseline-outside-the-story-at-close-out.md, design/issues/I-0106-flai-serve-appends-a-transition-note-to-a-story-s-notes-directly-under-a-table.md, design/issues/I-0107-flai-s-send-back-from-review-appends-its-transition-line-straight-after-a-table.md, design/issues/I-0092-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md, design/issues/I-0104-the-move-to-review-rebases-a-story-s-branch-over-a-wip-only-main-commit-so-a.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 4588
  priced_by: harness
  turns:
    - day: 2026-12-16
      ceremony: 8
      hand_edits: 1
      work: 239
  subagents:
    - type: fork
      runs: 2
      calls: 20
      cost: 0.7934
      last: 2026-12-16T02:58:41Z
  models:
    - model: claude-opus-5-5
      input: 566
      output: 58012
      cache_read: 57747355
      cache_write: 536265
      cost: 16.8884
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
      seconds: 66
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 29
          output: 235
          cache_read: 1106717
          cache_write: 181644
          cost: 1.3806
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
  delivery: 2026-12-16T12:12:00Z
  basis: "Its own forecast of 2h; 1st in the pull order with an in-progress limit of 2, behind S-0102."
  by: flai
  at: 2026-12-16T02:57:40Z
finalized:
  by: bytepunx
  at: 2026-12-09T05:17:43Z
---
# S-0105 Keep's Stripe key validation swallows Stripe's error and logs nothing, so a 400 at golden-path step 4c cannot say whether Stripe refused the key or the call failed

## Goal

This story remediates [I-0085](../../../design/issues/I-0085-keep-s-stripe-key-validation-swallows-stripe-s-error-and-logs-nothing-so-a-400.md), "Keep's Stripe key validation swallows Stripe's error and logs nothing, so a 400 at golden-path step 4c cannot say whether Stripe refused the key or the call failed". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0085 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0085 is closed with `flai issue close I-0085 --reason` saying what fixed it

## Tasks
- T-0440 keep's validateApiKey tells a refused key from a failed call, logs Stripe's error, and the PATCH answers 502 for a failed call
- T-0442 web's billing settings form says keep could not reach Stripe when keep answers 5xx, not that keep rejected the key
- T-0444 The operators guide documents stripe-config's 400 and 502 and keep's warn line, and I-0085 is closed
- T-0512 keep's stripe-config spec finds the key-check warn line by its fields, not its message text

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
- 2026-12-16T05:51:32Z: moved to in-progress: flai serve's checks of S-0105 against its kluster namespace ended failed, at the check golden-path, at commit 5b460231ea3f
