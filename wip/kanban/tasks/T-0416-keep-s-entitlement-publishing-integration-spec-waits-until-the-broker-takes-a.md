---
id: T-0416
type: task
nature: remediation
title: keep's entitlement-publishing integration spec waits until the broker takes a handshake before it connects
status: backlog
parent: S-0100
owner: bytepunx
created: 2026-12-07T01:34:28Z
updated: 2026-12-07T01:34:28Z
transitions: []
stream: S-0100
tags: [keep, testing]
touches: [keep/spec/lib/rabbitmq-broker.ts, keep/spec/behavior/rabbitmq-broker.spec.ts, keep/spec/integration/entitlement-publishing.integration.spec.ts, keep/vitest.config.ts, keep/TESTING.md]
---
# T-0416 keep's entitlement-publishing integration spec waits until the broker takes a handshake before it connects

## Work

Apply S-0087's fix to keep. First read the cause S-0087's T-0362 recorded on I-0067 and on TH-0152, and the helper and behavior spec S-0087's T-0363 wrote under `herald/spec/`.

- Add `keep/spec/lib/rabbitmq-broker.ts`, a copy of herald's broker helper adapted to keep. keep cannot import from herald, and the repository has no shared test package.
- Add `keep/spec/behavior/rabbitmq-broker.spec.ts`, the reproduction S-0087 used, adapted to keep's helper.
- In `keep/spec/integration/entitlement-publishing.integration.spec.ts`, the `beforeAll` gets the broker URL from the helper. Both `amqplib.connect` calls, the publisher's and the consumer's, then use that URL, not `container.getAmqpUrl()` straight after `start()`.
- Change `keep/vitest.config.ts` only if S-0087 changed `herald/vitest.config.ts` for the same cause, such as the hook bound or file parallelism. Keep its `setupFiles` as they are.
- Describe the helper where `keep/TESTING.md` describes `entitlement-publishing.integration.spec.ts`.

This task waits on no other task. It shares no path with the chronicle task, so the two can run together.

## Done when

- The behavior spec fails without the helper's wait and passes with it.
- `flai test` passes on `keep/spec/lib/rabbitmq-broker.ts`, including the keep and keep-integration tiers.
- The keep-integration tier passes 5 runs in a row.
- `keep/TESTING.md` names the helper and what it waits for.

## Notes
