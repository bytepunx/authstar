---
id: T-0303
type: task
nature: feature
title: chart/hook/src/rabbitmq-check.ts connects with each service's rabbitmqUrl and names the first refused, with its tests
status: backlog
parent: S-0070
owner: bytepunx
created: 2026-11-29T13:47:23Z
updated: 2026-11-29T13:47:23Z
transitions: []
stream: S-0070
tags: [hook]
touches: [chart/hook/src/rabbitmq-check.ts, chart/hook/src/rabbitmq-check.test.ts, chart/hook/package.json, chart/hook/package-lock.json]
---
# T-0303 chart/hook/src/rabbitmq-check.ts connects with each service's rabbitmqUrl and names the first refused, with its tests

## Work

Add `amqplib` to `chart/hook/package.json` at the version the services use, through `design/tech/npm.md`'s install-script approval. Write `chart/hook/src/rabbitmq-check.ts`: for each service in the hook's secrets input that reads RabbitMQ, take its `rabbitmqUrl`, report it missing when absent, open and close an AMQP connection with a short timeout, and on the first failure throw a `ProvisionError` naming the service, the host, the vhost, and the broker's reason, with the password redacted. Write `rabbitmq-check.test.ts` with an injected connect function: all connect, a refused login, an unknown vhost, an unreachable host, and a missing URL, and a check that no message carries the password. It waits for nothing and runs beside the ADR and the config task.

## Done when

- `flai test chart/hook/src/rabbitmq-check.ts` passes with the five cases
- `npm ci` in `chart/hook` passes with the new lock

## Notes
