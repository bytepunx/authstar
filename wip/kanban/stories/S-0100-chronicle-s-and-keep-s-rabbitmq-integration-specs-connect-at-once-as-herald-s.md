---
id: S-0100
type: story
nature: improvement
title: chronicle's and keep's RabbitMQ integration specs connect at once, as herald's did before S-0087
status: backlog
owner: alex
created: 2026-12-07T01:31:37Z
updated: 2026-12-07T01:35:22Z
transitions: []
tags: [chronicle, keep]
topics: [testing, integration, chronicle, keep]
touches: [chronicle/spec/lib/rabbitmq-broker.ts, chronicle/spec/behavior/rabbitmq-broker.spec.ts, chronicle/spec/integration/rabbitmq.integration.spec.ts, chronicle/vitest.config.ts, chronicle/TESTING.md, keep/spec/lib/rabbitmq-broker.ts, keep/spec/behavior/rabbitmq-broker.spec.ts, keep/spec/integration/entitlement-publishing.integration.spec.ts, keep/vitest.config.ts, keep/TESTING.md]
after: [S-0087]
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
    - kind: orchestrator
      seconds: 20
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 15
          output: 109
          cache_read: 444709
          cache_write: 77796
          cost: 0.5597
draft: true
forecast:
  duration: 1h30m
  delivery: 2026-12-08T08:13:00Z
  basis: "Its own forecast of 1h30m; 14th in the pull order with an in-progress limit of 2, behind S-0083, S-0087, S-0088, S-0090, S-0091, S-0079, S-0089, S-0092, S-0093, S-0094, S-0095, S-0096, S-0097, S-0098 and S-0099."
  by: flai
  at: 2026-12-07T01:35:03Z
---
# S-0100 chronicle's and keep's RabbitMQ integration specs connect at once, as herald's did before S-0087

## Goal

S-0087 makes herald's RabbitMQ integration spec wait until the broker accepts a handshake before it uses the broker (I-0067). chronicle's and keep's RabbitMQ specs use the same connect-at-once pattern (TH-0152), so they can fail the same way. Apply the cause S-0087 confirms and the fix it builds to both.

## Acceptance criteria
- [ ] chronicle's and keep's RabbitMQ integration specs wait as herald's does after S-0087, with the reproduction S-0087 used where it fits
- [ ] the chronicle and keep tiers pass

## Tasks
- T-0415 chronicle's RabbitMQ integration spec waits until the broker takes a handshake before it connects
- T-0416 keep's entitlement-publishing integration spec waits until the broker takes a handshake before it connects

## Notes

Raised by the operator on TH-0152. Waits for S-0087, whose T-0362 confirms the cause.

### Planning

`after` S-0087: this story reads three things S-0087 writes. They are the cause its T-0362 records on I-0067 and TH-0152, the broker helper and behavior spec its T-0363 writes under `herald/spec/`, and any `herald/vitest.config.ts` change made for that cause. The operator set this `after` on TH-0152.

Only two specs start a RabbitMQ container:

- `chronicle/spec/integration/rabbitmq.integration.spec.ts`: `beforeAll` calls `amqp.connect` and `buildConsumer` straight after `start()`.
- `keep/spec/integration/entitlement-publishing.integration.spec.ts`: `beforeAll` calls `amqplib.connect` twice after `start()`.

Neither has a retry. The repository has no shared test package, and the layout allows no new top-level folder. So each service gets its own copy of herald's helper under its `spec/lib/`.

The tasks form one layer, and they share no path:

| Layer | Task | after |
|-------|------|-------|
| 1 | T-0415 chronicle's spec waits for the broker's handshake | — |
| 1 | T-0416 keep's spec waits for the broker's handshake | — |

Touches, and where each came from. `flai touches suggest` had nothing to start from, because the story declared no touches. Given the two specs and the two TESTING.md files, it listed only files changed with keep's feature work, such as `keep/src/server.ts`, so none of them is taken.

| Path | Source | Why |
|------|--------|-----|
| chronicle/spec/integration/rabbitmq.integration.spec.ts | layout | chronicle's connect-at-once spec |
| chronicle/spec/lib/rabbitmq-broker.ts | design | New: chronicle's copy of S-0087's helper |
| chronicle/spec/behavior/rabbitmq-broker.spec.ts | design | New: the reproduction S-0087 used; criterion 1 |
| chronicle/vitest.config.ts | layout | Only if S-0087 changes herald's for the same cause |
| chronicle/TESTING.md | layout | Describes the integration tier |
| keep/spec/integration/entitlement-publishing.integration.spec.ts | layout | keep's connect-at-once spec |
| keep/spec/lib/rabbitmq-broker.ts | design | New: keep's copy of S-0087's helper |
| keep/spec/behavior/rabbitmq-broker.spec.ts | design | New: the reproduction S-0087 used; criterion 1 |
| keep/vitest.config.ts | layout | Only if S-0087 changes herald's for the same cause |
| keep/TESTING.md | layout | Describes the integration spec |

The design source here is S-0087's plan, which names herald's helper and behavior spec. No folder touches.

Figures:

- Forecast: `flai forecast` gave 23m, from 111 s × size 12 (2 criteria, 10 touches). I raised the duration to 1h30m. Each task adapts S-0087's helper and its behavior spec, then runs its integration tier at least 5 times in a row. With fix runs, that is at least 10 runs at about 1 min each. The story needs no reproduction runs, because S-0087 does that. flai sets the delivery from the duration and the story's place in the pull order.
- Cost of delay: S-0100 has no inputs and no epic, so `flai cod` cannot compute a value. I asked the operator on TH-0172, recommending `time_lost_per_cycle` 2m, the figure I-0067 gave herald's spec.
