---
id: S-0100
type: story
nature: improvement
title: chronicle's and keep's RabbitMQ integration specs connect at once, as herald's did before S-0087
status: done
owner: alex
created: 2026-12-07T01:31:37Z
updated: 2026-12-16T02:03:40Z
transitions:
  - to: ready
    at: 2026-12-07T22:15:47Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-09T00:05:36Z
    by: agent-S-0100
  - to: review
    at: 2026-12-09T00:24:07Z
    by: agent-S-0100
  - to: in-progress
    at: 2026-12-09T00:32:58Z
    by: flai
  - to: review
    at: 2026-12-16T02:02:47Z
    by: agent-S-0100
  - to: done
    at: 2026-12-16T02:03:40Z
    by: bytepunx
blocked:
  - from: 2026-12-09T00:58:14Z
    until: 2026-12-09T01:08:45Z
    reason: awaiting the operator on TH-0207
tags: [chronicle, keep]
topics: [testing, integration, chronicle, keep]
touches: [chronicle/spec/lib/rabbitmq-broker.ts, chronicle/spec/behavior/rabbitmq-broker.spec.ts, chronicle/spec/integration/rabbitmq.integration.spec.ts, chronicle/TESTING.md, keep/spec/lib/rabbitmq-broker.ts, keep/spec/behavior/rabbitmq-broker.spec.ts, keep/spec/integration/entitlement-publishing.integration.spec.ts, keep/TESTING.md, design/issues/I-0095-keep-s-boot-warm-pg-loss-integration-spec-fails-under-host-load-boot-takes-more.md, design/issues/summary.md, design/issues/I-0096-keep-s-slow-request-log-spec-failed-under-host-load-again-after-s-0086-s-fix-i.md, design/issues/I-0093-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md, design/issues/I-0092-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md]
after: [S-0087]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 3440
  priced_by: harness
  turns:
    - day: 2026-12-09
      ceremony: 2
      work: 108
    - day: 2026-12-16
      ceremony: 1
      work: 40
  subagents:
    - type: fork
      runs: 2
      calls: 43
      cost: 1.989
      last: 2026-12-09T00:06:26Z
  models:
    - model: claude-opus-5-5
      input: 420
      output: 56541
      cache_read: 36216008
      cache_write: 514517
      cost: 12.3558
  strategic:
    - kind: planner
      seconds: 4107
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 819
          output: 36875
          cache_read: 61849240
          cache_write: 266110
          cost: 24.5028
    - kind: orchestrator
      seconds: 138
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 87
          output: 554
          cache_read: 2497306
          cache_write: 446126
          cost: 3.1535
cost_of_delay:
  inputs:
    time_lost_per_cycle: 2m
    by: alex
    at: 2026-12-07T04:39:55Z
  value: 5
  by: agent
  at: 2026-12-07T04:40:00Z
forecast:
  duration: 1h30m
  delivery: 2026-12-09T14:44:00Z
  basis: "Its own forecast of 1h30m; 1st in the pull order with an in-progress limit of 2, behind S-0099."
  by: flai
  at: 2026-12-09T00:05:32Z
finalized:
  by: alex
  at: 2026-12-07T04:40:17Z
---
# S-0100 chronicle's and keep's RabbitMQ integration specs connect at once, as herald's did before S-0087

## Goal

S-0087 makes herald's RabbitMQ integration spec wait until the broker accepts a handshake before it uses the broker (I-0067). chronicle's and keep's RabbitMQ specs use the same connect-at-once pattern (TH-0152), so they can fail the same way. Apply the cause S-0087 confirms and the fix it builds to both.

## Acceptance criteria
- [x] chronicle's and keep's RabbitMQ integration specs wait as herald's does after S-0087, with the reproduction S-0087 used where it fits
- [x] the chronicle and keep tiers pass

## Tasks
- T-0415 chronicle's RabbitMQ integration spec starts the broker through a helper with S-0087's longer startup timeout
- T-0416 keep's entitlement-publishing integration spec starts the broker through a helper with S-0087's longer startup timeout

## Notes

Raised by the operator on TH-0152. Waits for S-0087, whose T-0362 confirms the cause.

### Planning

`after` S-0087: this story reads two things S-0087 writes. The first is the cause its T-0362 found, which S-0087's narrative `## Decisions` and I-0067 record. The second is the broker helper and behavior spec its T-0363 writes under `herald/spec/`. The operator set this `after` on TH-0152.

The cause T-0362 found, in 21 runs with 2 failures: `@testcontainers/rabbitmq` 12.2.1 waits at most 30 s for "Server startup complete". RabbitMQ takes 17–21 s to start alone and 25–32 s with other containers starting at once. Every immediate connect succeeded, so it was not a handshake reset. herald's fix starts the container with a 90 s startup timeout through `herald/spec/lib/rabbitmq-broker.ts`, and raises the `beforeAll` bound to 120 s. `herald/vitest.config.ts` stays unchanged.

Only two specs start a RabbitMQ container, both with the default startup timeout and a 90 s hook:

- `chronicle/spec/integration/rabbitmq.integration.spec.ts`
- `keep/spec/integration/entitlement-publishing.integration.spec.ts`

The repository has no shared test package, and the layout allows no new top-level folder. So each service gets its own copy of herald's helper under its `spec/lib/`.

The tasks form one layer, and they share no path:

| Layer | Task | after |
|-------|------|-------|
| 1 | T-0415 chronicle's spec starts the broker through the helper | — |
| 1 | T-0416 keep's spec starts the broker through the helper | — |

Touches, and where each came from. `flai touches suggest` had nothing to start from, because the story declared no touches. Given the two specs and the two TESTING.md files, it listed only files changed with keep's feature work, such as `keep/src/server.ts`, so none of them is taken.

| Path | Source | Why |
|------|--------|-----|
| chronicle/spec/integration/rabbitmq.integration.spec.ts | layout | chronicle's spec, started with the default timeout |
| chronicle/spec/lib/rabbitmq-broker.ts | design | New: chronicle's copy of S-0087's helper |
| chronicle/spec/behavior/rabbitmq-broker.spec.ts | design | New: adapted from S-0087's behavior spec; criterion 1 |
| chronicle/TESTING.md | layout | Describes the integration tier |
| keep/spec/integration/entitlement-publishing.integration.spec.ts | layout | keep's spec, started with the default timeout |
| keep/spec/lib/rabbitmq-broker.ts | design | New: keep's copy of S-0087's helper |
| keep/spec/behavior/rabbitmq-broker.spec.ts | design | New: adapted from S-0087's behavior spec; criterion 1 |
| keep/TESTING.md | layout | Describes the integration spec |

The design source here is S-0087's narrative, which names herald's helper and behavior spec. I dropped `chronicle/vitest.config.ts` and `keep/vitest.config.ts` once T-0362 showed the hook bound was not the cause. No folder touches.

Figures:

- Forecast: `flai forecast` gave 23m, from 111 s × size 12, when the story had 10 touches. It now has 8. I raised the duration to 1h30m. Each task adapts S-0087's helper and its behavior spec, then runs its integration tier at least 5 times in a row, some under load. With fix runs, that is at least 10 runs at about 1 min each. The story needs no reproduction runs, because S-0087 did them. flai sets the delivery from the duration and the story's place in the pull order.
- Cost of delay: S-0100 has no inputs and no epic, so `flai cod` cannot compute a value. I asked the operator on TH-0172, recommending `time_lost_per_cycle` 2m, the figure I-0067 gave herald's spec.
- 2026-12-09T00:32:58Z: moved to in-progress: flai serve's checks of S-0100 against its kluster namespace ended failed, at the check golden-path, at commit a9785a3f2312
