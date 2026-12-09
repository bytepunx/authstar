---
id: D-0152
title: "A RabbitMQ testcontainer that fails beforeAll with 'Server startup complete not received after 30000ms' crossed @testcontainers/rabbitmq's 30 s startup timeout on a loaded host: herald starts it with 90 s through spec/lib/rabbitmq-broker.ts, and S-0100 gives keep and chronicle the same"
kind: cause
sources: [S-0087, I-0067, S-0100]
topics: [testing, integration, herald, keep, chronicle, node]
paths: [herald/spec/lib/rabbitmq-broker.ts, herald/spec/behavior/rabbitmq-broker.spec.ts, herald/spec/integration/rabbitmq.integration.spec.ts, keep/spec/integration/entitlement-publishing.integration.spec.ts, design/tech/testcontainers.md]
date: 2026-12-07
status: active
absorbed_by: ""
asked_again: []
cited: [S-0100]
---

# D-0152 A RabbitMQ testcontainer that fails beforeAll with 'Server startup complete not received after 30000ms' crossed @testcontainers/rabbitmq's 30 s startup timeout on a loaded host: herald starts it with 90 s through spec/lib/rabbitmq-broker.ts, and S-0100 gives keep and chronicle the same

S-0087's T-0362 reproduced I-0067 in 21 runs of herald's integration tier, at host load average 20–27. Two runs failed in the RabbitMQ file's `beforeAll` with `Error: Log message "Server startup complete" not received after 30000ms`. `@testcontainers/rabbitmq` 12.2.1 waits for that log line with `.withStartupTimeout(30_000)`. RabbitMQ took 17–21 s to start alone and 25–32 s when the Postgres files' containers started beside it. An `amqp.connect` straight after `start()` succeeded 11 of 11 times, so the cause is the container's startup timeout, not a handshake reset and not the hook's bound.

The fix, T-0363: `herald/spec/lib/rabbitmq-broker.ts` starts the broker with a 90 s startup timeout, about three times the slowest start measured, and the spec's `beforeAll` bound rose to 120 s so the consumers keep room after it. `herald/vitest.config.ts` stayed unchanged. `herald/spec/behavior/rabbitmq-broker.spec.ts` pins the bound by reading testcontainers' protected `startupTimeoutMs` field. That ties it to testcontainers 12.x internals, accepted because it is the only way to observe the bound without Docker. The RabbitMQ file then passed 10 of 10 loaded runs.

keep's and chronicle's RabbitMQ integration specs still start the broker on the 30 s default. S-0100 (T-0415, T-0416) moves them onto a helper with S-0087's longer timeout. Until it lands, D-0141's rerun advice holds for them. lookout also uses `@testcontainers/rabbitmq` (`design/tech/testcontainers.md`).

Source: S-0087 (`wip/archive/agents/S-0087.md` § Decisions); I-0067 § Remediation; S-0100.
