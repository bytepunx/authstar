---
id: T-0415
type: task
nature: remediation
title: chronicle's RabbitMQ integration spec waits until the broker takes a handshake before it connects
status: backlog
parent: S-0100
owner: bytepunx
created: 2026-12-07T01:34:09Z
updated: 2026-12-07T01:34:09Z
transitions: []
stream: S-0100
tags: [chronicle, testing]
touches: [chronicle/spec/lib/rabbitmq-broker.ts, chronicle/spec/behavior/rabbitmq-broker.spec.ts, chronicle/spec/integration/rabbitmq.integration.spec.ts, chronicle/vitest.config.ts, chronicle/TESTING.md]
---
# T-0415 chronicle's RabbitMQ integration spec waits until the broker takes a handshake before it connects

## Work

Apply S-0087's fix to chronicle. First read the cause S-0087's T-0362 recorded on I-0067 and on TH-0152, and the helper and behavior spec S-0087's T-0363 wrote under `herald/spec/`.

- Add `chronicle/spec/lib/rabbitmq-broker.ts`, a copy of herald's broker helper adapted to chronicle. chronicle cannot import from herald, and the repository has no shared test package.
- Add `chronicle/spec/behavior/rabbitmq-broker.spec.ts`, the reproduction S-0087 used, adapted to chronicle's helper.
- In `chronicle/spec/integration/rabbitmq.integration.spec.ts`, the `beforeAll` gets the broker URL from the helper. The publisher's `amqp.connect` and `buildConsumer` then use that URL, not `container.getAmqpUrl()` straight after `start()`.
- Change `chronicle/vitest.config.ts` only if S-0087 changed `herald/vitest.config.ts` for the same cause, such as the hook bound or file parallelism.
- Describe the helper in the integration section of `chronicle/TESTING.md`.

This task waits on no other task. It shares no path with the keep task, so the two can run together.

## Done when

- The behavior spec fails without the helper's wait and passes with it.
- `flai test` passes on `chronicle/spec/lib/rabbitmq-broker.ts`, including the chronicle and chronicle-integration tiers.
- The chronicle-integration tier passes 5 runs in a row.
- `chronicle/TESTING.md` names the helper and what it waits for.

## Notes
