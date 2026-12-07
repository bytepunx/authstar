---
id: T-0363
type: task
nature: remediation
title: Herald's RabbitMQ integration spec waits until the broker takes a handshake before it connects
status: done
parent: S-0087
owner: bytepunx
created: 2026-12-05T20:12:59Z
updated: 2026-12-07T01:58:02Z
transitions:
  - to: ready
    at: 2026-12-07T01:50:01Z
    by: agent-S-0087
  - to: in-progress
    at: 2026-12-07T01:50:01Z
    by: agent-S-0087
  - to: done
    at: 2026-12-07T01:58:02Z
    by: agent-S-0087
stream: S-0087
tags: [herald, testing]
touches: [herald/spec/lib/rabbitmq-broker.ts, herald/spec/behavior/rabbitmq-broker.spec.ts, herald/spec/integration/rabbitmq.integration.spec.ts]
after: [T-0362]
usage:
  source: log
  seconds: 481
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 41
      output: 8814
      cache_read: 2583552
      cache_write: 59056
      cost: 1.1339
---
# T-0363 Herald's RabbitMQ integration spec waits until the broker takes a handshake before it connects

## Work

This task waits for T-0362, because the fix depends on the cause T-0362 records on I-0067. Build the fix for that cause. If T-0362 found no failure, build the default below, which guards against both candidate causes.

The default fix:

- Add `herald/spec/lib/rabbitmq-broker.ts`. It starts `RabbitMQContainer`, waits for the log line and for the AMQP port to listen, and then opens a real `amqplib` connection, retrying a refused connection or a handshake reset ("Socket closed abruptly during opening handshake") with a short backoff, up to a bound well inside the hook's timeout. Only after that does it give the spec the URL and the open connection. When the bound runs out, it throws the last error with the attempt count, so that a failure names its cause.
- Use the helper in `herald/spec/integration/rabbitmq.integration.spec.ts`, for the publisher connection and before `buildCommsConsumer` and `buildContactLifecycleConsumer`.
- Add `herald/spec/behavior/rabbitmq-broker.spec.ts`. It reproduces the cause with no Docker: a local TCP server closes the first connections during the handshake, the helper's connect-and-retry step goes on until it succeeds, and when the server never accepts, the helper fails with the last error.
- Change `herald/vitest.config.ts` only if T-0362 shows that the two integration files' parallel container starts run the hook past its bound. If so, run the integration files one at a time, or raise the bound, and say which and why in the narrative.

Leave chronicle's and keep's RabbitMQ specs as they are, even though they use the same pattern. The story's thread proposes them as follow-up work.

## Done when

- `flai test` on the changed paths passes, including the herald-integration tier.
- The new behavior spec fails against the spec's old connect-at-once code and passes with the helper.
- `scripts/integration.sh herald` passes 10 runs in a row, at least one of them with a cold image cache or alongside another integration suite.

## Notes
