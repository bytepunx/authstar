---
id: S-0087
type: story
nature: improvement
title: Herald's RabbitMQ integration spec failed once at main and passed six runs after
status: done
owner: bytepunx
created: 2026-12-05T20:09:34Z
updated: 2026-12-07T20:01:47Z
transitions:
  - to: ready
    at: 2026-12-06T07:23:52Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-07T01:32:06Z
    by: agent-S-0087
  - to: review
    at: 2026-12-07T02:00:05Z
    by: agent-S-0087
  - to: done
    at: 2026-12-07T20:01:47Z
    by: bytepunx
tags: []
topics: [testing, integration, herald]
touches: [herald/spec/integration/rabbitmq.integration.spec.ts, herald/spec/lib/rabbitmq-broker.ts, herald/spec/behavior/rabbitmq-broker.spec.ts, herald/TESTING.md, design/issues/I-0067-herald-s-rabbitmq-integration-spec-failed-once-at-main-and-passed-six-runs-after.md, design/issues/summary.md, design/issues/I-0080-herald-s-boot-seed-pg-loss-integration-spec-can-fail-when-boot-takes-a-third.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1686
  priced_by: harness
  turns:
    - day: 2026-12-07
      ceremony: 2
      test_runs: 1
      work: 32
  models:
    - model: claude-opus-5-5
      input: 144
      output: 30939
      cache_read: 9068344
      cache_write: 207290
      cost: 3.9799
  strategic:
    - kind: orchestrator
      seconds: 69
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 42
          output: 296
          cache_read: 1250339
          cache_write: 204388
          cost: 1.5612
cost_of_delay:
  inputs:
    time_lost_per_cycle: 2m
    by: flai
    at: 2026-12-05T20:09:34Z
  value: 5
  by: planner-S-0087
  at: 2026-12-05T20:13:36Z
forecast:
  duration: 2h
  delivery: 2026-12-07T19:04:00Z
  basis: "Its own forecast of 2h; 1st in the pull order with an in-progress limit of 2, behind S-0083."
  by: flai
  at: 2026-12-07T01:32:01Z
finalized:
  by: bytepunx
  at: 2026-12-06T07:22:54Z
---
# S-0087 Herald's RabbitMQ integration spec failed once at main and passed six runs after

## Goal

This story remediates [I-0067](../../../design/issues/I-0067-herald-s-rabbitmq-integration-spec-failed-once-at-main-and-passed-six-runs-after.md), "Herald's RabbitMQ integration spec failed once at main and passed six runs after". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0067 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0067 is closed with `flai issue close I-0067 --reason` saying what fixed it

## Tasks
- T-0362 Reproduce herald's RabbitMQ integration failure and record its error text on I-0067
- T-0363 Herald's RabbitMQ integration spec waits until the broker takes a handshake before it connects
- T-0364 herald/TESTING.md describes the broker helper, and I-0067 is closed with what fixed it

## Notes

Cost of delay inputs set by flai from I-0067. time_lost_per_cycle 2m: 2m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-02T18:01:50Z, 3.1 days before this story; under one cycle counts as one).

### Planning

Proposed cause, from I-0067's one instance and S-0064's narrative: the suite's `beforeAll` failed. herald's 4 RabbitMQ tests were skipped and the 7 Postgres tests passed. Its error text was not captured. The likeliest causes are these two:

- The broker was not ready for a handshake. `@testcontainers/rabbitmq` 12.2.1 waits only for the log line "Server startup complete". The spec's `amqp.connect` and both consumer builders then connect at once, with no retry. A reset during the opening handshake fails the hook.
- The hook ran past its 90 s bound. vitest runs both integration files in parallel, so the Postgres and RabbitMQ containers start together, and the run took 43–66 s when it passed.

The tasks fall into three layers, one task each:

| Layer | Task | after |
|-------|------|-------|
| 1 | T-0362 reproduces the failure and records its error text on I-0067 | — |
| 2 | T-0363 fixes the cause T-0362 found | T-0362 |
| 3 | T-0364 documents the fix in herald/TESTING.md and closes I-0067 | T-0363 |

T-0363's default fix is a spec helper. It waits for the AMQP port and checks that a real handshake succeeds, with a bounded retry, before the spec and the consumers get the URL. A behavior spec reproduces the handshake reset against a local socket.

Touches, and where each came from (`flai touches suggest` had nothing to start from, because the story declared no touches):

| Path | Source | Why |
|------|--------|-----|
| herald/spec/integration/rabbitmq.integration.spec.ts | layout | The failing spec, named by I-0067 |
| herald/spec/lib/rabbitmq-broker.ts | layout | A new helper that starts the broker and waits until it takes a handshake |
| herald/spec/behavior/rabbitmq-broker.spec.ts | layout | A new spec that reproduces the handshake reset; criterion 1 |
| herald/vitest.config.ts | layout | Only if T-0362 shows that the parallel container start runs past the hook's bound |
| herald/TESTING.md | layout | Documents the integration tier |
| design/issues/I-0067-…md | design | T-0362's instance and T-0364's close; criterion 2 |
| design/issues/summary.md | design | `flai issue bump` and `flai issue close` rewrite it |

No folder touches. No `after`: the story reads no other story's output. S-0064 made herald-integration a tier, and that is already on main.

Figures:

- Forecast: `flai forecast` gave 17m, from 107 s × size 9 (2 criteria, 7 touches), with delivery at 2026-12-06T00:22Z. I raised the duration to 2h. T-0362 alone runs the herald integration suite about 20 times at 43–66 s each, which is about 20 min. T-0363's done-when adds 10 more runs, and there is the fix and its spec on top. The delivery date moves later by the 1h43m added, to 2026-12-06T02:05Z.
- Cost of delay: `flai cod` gives 5.00 USD a week, from the operator's input of 2m lost per 168h cycle at 150 USD an hour. It stands as computed. It does not count a stopped close-out now that herald-integration is a tier, because that input is the operator's to raise.
