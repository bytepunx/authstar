---
id: T-0305
type: task
nature: feature
title: The hook runs the RabbitMQ check before it writes any bundle, and stops the install on its failure
status: done
parent: S-0070
owner: bytepunx
created: 2026-11-29T13:47:33Z
updated: 2026-12-02T19:20:23Z
transitions:
  - to: ready
    at: 2026-12-02T19:19:16Z
    by: agent-S-0070
  - to: in-progress
    at: 2026-12-02T19:19:16Z
    by: agent-S-0070
  - to: done
    at: 2026-12-02T19:20:23Z
    by: agent-S-0070
stream: S-0070
tags: [hook]
touches: [chart/hook/src/runner.ts, chart/hook/src/runner.test.ts, chart/hook/src/index.ts]
after: [T-0303, T-0304]
usage:
  source: log
  seconds: 67
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 16
      output: 3792
      cache_read: 1174548
      cache_write: 19683
      cost: 0.4555
---
# T-0305 The hook runs the RabbitMQ check before it writes any bundle, and stops the install on its failure

## Work

In `chart/hook/src/runner.ts`, run the RabbitMQ check before the first `PutServiceConfig` when `hook.checks.rabbitmq` is on, and stop with its error, writing no bundle. Extend `runner.test.ts`: the check runs first, a failure writes nothing, and the switch off skips it. It waits for the check module and the switch it reads.

## Done when

- `flai test chart/hook/src/runner.ts` passes with the new cases and every existing one

## Notes

S-0069 also adds a step to `runner.ts` before the bundles; whichever lands second keeps both, the policy grants first.
