---
id: I-0067
title: Herald's RabbitMQ integration spec failed once at main and passed six runs after
class: impression
status: closed
count: 2
cost: 9m
first_reported: 2026-12-02T18:01:50Z
last_reported: 2026-12-07T01:49:37Z
updated: 2026-12-07T01:59:04Z
---

# I-0067 Herald's RabbitMQ integration spec failed once at main and passed six runs after

## Description
Herald's RabbitMQ integration spec failed once at main and passed six runs after

## Instances

### 2026-12-02T18:01:50Z
Story: S-0064.
T-0270 ran each testcontainers suite at main through scripts/integration.sh. herald's first run failed spec/integration/rabbitmq.integration.spec.ts ("herald -- real RabbitMQ": 7 passed, 4 skipped, which looks like a setup failure in that file); the next six runs passed 11/11. The error text was not captured. Now that herald-integration is a test tier (S-0064), a flaky container start would stop a close-out that selects it.

### 2026-12-07T01:49:37Z
Story: S-0087.
T-0362 reproduced it. 21 runs of herald's integration tier: 1 with a cold image cache, 2 with the RabbitMQ file alone, 4 with chronicle's integration suite in parallel, 14 plain; host load average 20–27 on 24 cores. 2 plain runs failed with the original shape (15 passed, 4 skipped) in the RabbitMQ file's beforeAll: `Error: Log message "Server startup complete" not received after 30000ms` (testcontainers wait-strategies/log-wait-strategy.js:27). `@testcontainers/rabbitmq` 12.2.1 waits for that log line with `.withStartupTimeout(30_000)`. A probe measured RabbitMQ's start at 17–21 s alone and 25–32 s with four containers starting at once, and an `amqp.connect` straight after `start()` succeeded 11 of 11 times. Cause: the container's 30 s startup timeout, crossed when the broker starts alongside the Postgres files' containers on a loaded host. Not a handshake reset, and not the hook's 90 s bound.

## Remediation

Story S-0087 remediates this issue, created from it at 2026-12-05T20:09:34Z.
Closed 2026-12-07T01:59:04Z: Fixed by S-0087. Cause, found by T-0362 (2 of 21 runs failed): `@testcontainers/rabbitmq` 12.2.1 waits only 30 s for RabbitMQ's "Server startup complete" log line. The broker took up to 32 s when the Postgres files' containers started alongside it, so beforeAll failed with `Log message "Server startup complete" not received after 30000ms`. It was not a handshake reset. Fix (T-0363): herald/spec/lib/rabbitmq-broker.ts starts the broker with a 90 s startup timeout, and the spec's hook bound is 120 s. herald/spec/behavior/rabbitmq-broker.spec.ts reproduces the old 30 s bound and pins the new one. The RabbitMQ file then passed 10 of 10 runs at load average 18–25, one of them alongside chronicle's suite. A separate Postgres flake in one of those runs is I-0080.
