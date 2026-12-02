---
id: T-0303
type: task
nature: feature
title: chart/hook/src/rabbitmq-check.ts connects with each service's rabbitmqUrl and names the first refused, with its tests
status: done
parent: S-0070
owner: bytepunx
created: 2026-11-29T13:47:23Z
updated: 2026-12-02T19:19:08Z
transitions:
  - to: ready
    at: 2026-12-02T19:16:43Z
    by: agent-S-0070
  - to: in-progress
    at: 2026-12-02T19:16:43Z
    by: agent-S-0070
  - to: done
    at: 2026-12-02T19:19:08Z
    by: agent-S-0070
stream: S-0070
tags: [hook]
touches: [chart/hook/src/rabbitmq-check.ts, chart/hook/src/rabbitmq-check.test.ts, chart/hook/package.json, chart/hook/package-lock.json]
usage:
  source: log
  seconds: 145
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 23
      output: 5493
      cache_read: 1701470
      cache_write: 28512
      cost: 0.6598
---
# T-0303 chart/hook/src/rabbitmq-check.ts connects with each service's rabbitmqUrl and names the first refused, with its tests

## Work

Add `amqplib` to `chart/hook/package.json` at the version the services use, through `design/tech/npm.md`'s install-script approval. Write `chart/hook/src/rabbitmq-check.ts`: for each service in the hook's secrets input that reads RabbitMQ, take its `rabbitmqUrl`, report it missing when absent, open and close an AMQP connection with a short timeout, and on the first failure throw a `ProvisionError` naming the service, the host, the vhost, and the broker's reason, with the password redacted. Write `rabbitmq-check.test.ts` with an injected connect function: all connect, a refused login, an unknown vhost, an unreachable host, and a missing URL, and a check that no message carries the password. It waits for nothing and runs beside the ADR and the config task.

## Done when

- `flai test chart/hook/src/rabbitmq-check.ts` passes with the five cases
- `npm ci` in `chart/hook` passes with the new lock

## Notes
