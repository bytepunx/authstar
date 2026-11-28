---
id: S-0061
type: story
nature: remediation
title: Keep's Stripe webhook handler never answers checkout.session.completed right after keep's signet-coordinated restart, so portcullis answers 502 and golden-path step 4c fails
status: in-progress
owner: alex
created: 2026-11-28T22:01:16Z
updated: 2026-11-28T23:09:23Z
transitions:
  - to: ready
    at: 2026-11-28T22:08:16Z
    by: alex
  - to: in-progress
    at: 2026-11-28T22:08:29Z
    by: agent-S-0061
blocked:
  - from: 2026-11-28T22:32:06Z
    until: 2026-11-28T22:53:17Z
    reason: awaiting the operator on TH-0119
  - from: 2026-11-28T22:53:59Z
    until: 2026-11-28T22:54:38Z
    reason: awaiting the operator on TH-0119
  - from: 2026-11-28T22:55:07Z
    until: 2026-11-28T23:09:06Z
    reason: awaiting the operator on TH-0119
  - from: 2026-11-28T23:09:23Z
    reason: awaiting the operator on TH-0119
tags: [keep]
topics: [keep, billing, node, testing, kluster]
touches: [keep/spec/integration/webhook-after-restart.integration.spec.ts, keep/TESTING.md, keep/src/lib/slow-request-log.ts, keep/spec/behavior/slow-request-log.spec.ts, keep/src/lib/build-app.ts, keep/src/server.ts, keep/src/lib/warm-search-adapters.ts, keep/spec/behavior/warm-search-adapters.spec.ts, design/issues/I-0056-keep-s-stripe-webhook-handler-never-answers-checkout-session-completed-right.md, design/issues/summary.md, design/issues/I-0059-haberdasher-2-0-0-s-hash-queue-never-settles-a-caller-s-promise-when-its-task.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1487
  priced_by: harness
  turns:
    - day: 2026-11-28
      ceremony: 2
      work: 94
  models:
    - model: claude-opus-5-5
      input: 324
      output: 79956
      cache_read: 27870361
      cache_write: 342760
      cost: 9.5591
  strategic:
    - kind: planner
      seconds: 127
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 42
          output: 10739
          cache_read: 2096793
          cache_write: 65292
          cost: 1.1566
    - kind: orchestrator
      seconds: 173
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 111
          output: 823
          cache_read: 3475835
          cache_write: 398010
          cost: 4.165
cost_of_delay:
  inputs:
    time_lost_per_cycle: 30m
    by: flai
    at: 2026-11-28T22:01:16Z
  value: 75
  by: planner-S-0061
  at: 2026-11-28T22:04:21Z
forecast:
  duration: 1h30m
  delivery: 2026-12-03T04:33:00Z
  basis: "Its own forecast of 1h30m; 19th in the pull order with an in-progress limit of 4, behind S-0057, S-0058, S-0059, S-0029, S-0034, S-0035, S-0036, S-0040, S-0041, S-0042, S-0044, S-0045, S-0047, S-0049, S-0050, S-0051, S-0054 and S-0060."
  by: flai
  at: 2026-11-28T22:07:40Z
finalized:
  by: alex
  at: 2026-11-28T22:08:15Z
---
# S-0061 Keep's Stripe webhook handler never answers checkout.session.completed right after keep's signet-coordinated restart, so portcullis answers 502 and golden-path step 4c fails

## Goal

This story remediates [I-0056](../../../design/issues/I-0056-keep-s-stripe-webhook-handler-never-answers-checkout-session-completed-right.md), "Keep's Stripe webhook handler never answers checkout.session.completed right after keep's signet-coordinated restart, so portcullis answers 502 and golden-path step 4c fails". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0056 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0056 is closed with `flai issue close I-0056 --reason` saying what fixed it

## Tasks
- T-0263 An integration spec against real Postgres reproduces I-0056: keep's first checkout.session.completed after a fresh start on an existing database stalls after its write
- T-0264 Keep logs a request open or finished past 2 s with its route, method, and elapsed time, so the next stall names where it waits
- T-0265 Keep warms the search adapter of every consequent type it finds before it listens, so its first webhook after a restart runs no DDL
- T-0266 Golden-path step 4c passes on a fresh kluster deploy of S-0061 and its rerun, then I-0056 is closed

## Notes

Cost of delay inputs set by flai from I-0056. time_lost_per_cycle 30m: 30m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-28T06:11:04Z, 0.7 days before this story; under one cycle counts as one).

### Planning

Proposed cause, from I-0056's instance and the code: the stall is a Postgres call, not RabbitMQ. Keep's entitlement publish (`keep/src/lib/amqp-entitlement-publisher.ts`) calls `channel.publish` without awaiting a confirm, so it cannot hang the handler, and tower's grant arrived. After the `subscription.create` write, `onSubscriptionActivated` in `keep/src/routes/webhooks.ts` awaits only consequent calls: `findActiveTrial` (the process's first `find('trial')`), `sequences.next` (the first `entitlementSequence` handle, chained per scope with no timeout in `keep/src/lib/consequent-sequence-provider.ts`), and then `stripeEvent.record`. S-0053 found that consequent creates a type's search adapter, running its DDL, on the first `find()` of that type in a process, and that tower stalled on it after every restart. Keep warms nothing before it listens (`keep/src/server.ts`), and keep restarts by exiting under signet's restart lock, so the first webhook after each restart runs that DDL mid-request. The proposed fix is S-0053's: warm each type keep finds before it listens. T-0263 confirms the cause before T-0265 builds it.

The 503 "degraded" answers from `/me/subscription` in the instance are not keep's: `keep/src/routes/me.ts` answers 503 when portcullis's token says tower was unreachable (ADR-0003), which is tower's I-0051, fixed by S-0053.

Touches, each a file:

| Touch | Source |
|-------|--------|
| `keep/spec/integration/webhook-after-restart.integration.spec.ts` | layout: keep's real-Postgres specs live in `keep/spec/integration/` (T-0263, T-0265) |
| `keep/TESTING.md` | layout: it lists keep's specs and tiers (T-0263, T-0265) |
| `keep/src/lib/slow-request-log.ts`, `keep/spec/behavior/slow-request-log.spec.ts`, `keep/src/lib/build-app.ts` | design: S-0053's `tower/src/lib/slow-request-log.ts`, so the next stall names its route (T-0264) |
| `keep/src/server.ts`, `keep/src/lib/warm-search-adapters.ts`, `keep/spec/behavior/warm-search-adapters.spec.ts` | design: S-0053's warm-up in `tower/src/server.ts`; layout (T-0265) |
| `design/issues/I-0056-…md`, `design/issues/summary.md` | goal and criterion 2 (T-0266) |

`flai touches suggest S-0061` listed nothing, since the story declared no touches. No folder touch is kept. No `after`: the story reads nothing an open story writes; S-0053, whose warm-up it copies, is done.

Figures:

- Forecast: `flai forecast` gave 7m, from size 2 with no touches. Raised to 1h30m: S-0053, the same post-restart stall in tower, took 1h22m of agent time over five tasks, with a real-Postgres reproduction and kluster golden-path runs, as T-0263 and T-0266 need here. Delivery is moved by the same 1h23m, to 2026-12-03T07:16:00Z.
- Cost of delay: 75 USD a week, as `flai cod` works it out from flai's input of 30m lost per 168h cycle at 150 USD an hour. It stands: one occurrence, and each one fails a review's golden-path checks for 30m.

Layers: T-0263 and T-0264 first, together; T-0265 after T-0263; T-0266 after T-0264 and T-0265.
