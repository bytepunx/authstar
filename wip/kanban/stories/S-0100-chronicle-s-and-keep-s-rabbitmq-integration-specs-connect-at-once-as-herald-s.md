---
id: S-0100
type: story
nature: improvement
title: chronicle's and keep's RabbitMQ integration specs connect at once, as herald's did before S-0087
status: backlog
owner: alex
created: 2026-12-07T01:31:37Z
updated: 2026-12-07T01:35:03Z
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
      seconds: 6
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 4
          output: 35
          cache_read: 110533
          cache_write: 20071
          cost: 0.1399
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
