---
id: D-0152
title: "A RabbitMQ testcontainer that fails beforeAll with 'Server startup complete not received after 30000ms' crossed @testcontainers/rabbitmq's 30 s startup timeout on a loaded host: herald starts it with 90 s through spec/lib/rabbitmq-broker.ts, and S-0100 gives keep and chronicle the same"
kind: cause
sources: [S-0087, I-0067, S-0100, S-0120, I-0098]
topics: [testing, integration, herald, keep, chronicle, lookout, node]
paths: [herald/spec/lib/rabbitmq-broker.ts, herald/spec/behavior/rabbitmq-broker.spec.ts, herald/spec/integration/rabbitmq.integration.spec.ts, keep/spec/integration/entitlement-publishing.integration.spec.ts, design/tech/testcontainers.md, keep/spec/lib/rabbitmq-broker.ts, keep/spec/behavior/rabbitmq-broker.spec.ts, chronicle/spec/lib/rabbitmq-broker.ts, chronicle/spec/behavior/rabbitmq-broker.spec.ts, chronicle/spec/integration/rabbitmq.integration.spec.ts, lookout/spec/integration/events.integration.spec.ts, design/issues/I-0098-chronicle-s-rabbitmq-integration-spec-fails-under-host-load-the-broker.md]
date: 2026-12-07
status: active
absorbed_by: ""
asked_again: []
cited: [S-0100]
---

# D-0152 A RabbitMQ testcontainer that fails beforeAll with 'Server startup complete not received after 30000ms' crossed @testcontainers/rabbitmq's 30 s startup timeout on a loaded host: herald starts it with 90 s through spec/lib/rabbitmq-broker.ts, and S-0100 gives keep and chronicle the same

S-0087's T-0362 reproduced I-0067 in 21 runs of herald's integration tier, at host load average 20–27. Two runs failed in the RabbitMQ file's `beforeAll` with `Error: Log message "Server startup complete" not received after 30000ms`. `@testcontainers/rabbitmq` 12.2.1 waits for that log line with `.withStartupTimeout(30_000)`. RabbitMQ took 17–21 s to start alone and 25–32 s when the Postgres files' containers started beside it. An `amqp.connect` straight after `start()` succeeded 11 of 11 times, so the cause is the container's startup timeout, not a handshake reset and not the hook's bound.

The fix, T-0363: `herald/spec/lib/rabbitmq-broker.ts` starts the broker with a 90 s startup timeout, about three times the slowest start measured, and the spec's `beforeAll` bound rose to 120 s so the consumers keep room after it. `herald/vitest.config.ts` stayed unchanged. `herald/spec/behavior/rabbitmq-broker.spec.ts` pins the bound by reading testcontainers' protected `startupTimeoutMs` field. That ties it to testcontainers 12.x internals, accepted because it is the only way to observe the bound without Docker. The RabbitMQ file then passed 10 of 10 loaded runs.

S-0100 (accepted 2026-12-16) gave keep and chronicle the same: `keep/spec/lib/rabbitmq-broker.ts` and `chronicle/spec/lib/rabbitmq-broker.ts` copy herald's helper, with `BROKER_STARTUP_TIMEOUT_MS = 90_000` and the 120 s hook bound, and each project's `spec/behavior/rabbitmq-broker.spec.ts` pins it. Its narrative's Decisions: chronicle-integration "passed 5 of 5 runs in a row, runs 1, 3, and 4 beside keep's integration tier; the behavior spec failed with the timeout set to 30 s", and keep's RabbitMQ file "passed every run that reached it". keep's other integration failures in those runs were I-0095 (D-0181).

S-0120 (accepted 2026-12-22) confirmed the 90 s is enough for chronicle and closed I-0098 with no file changed. On 2026-12-18, on a 24-core host at load average 13–21, chronicle-integration passed 5 of 5 runs at main 46aeee6c. Its agent timed the broker from the container's own docker log timestamps, from container start to the "Server startup complete" line. The broker took 23.6–25.4 s on a quieter host and 28.9–29.3 s beside herald's and keep's integration brokers. Its narrative's Decisions: "Starts under load came within 1 s of testcontainers' old 30 s default and used under a third of the helper's 90 s". So the timeout stays at 90 s.

lookout's `spec/integration/events.integration.spec.ts` still starts `new RabbitMQContainer('rabbitmq:3-management')` on the 30 s default, with no helper (`design/tech/testcontainers.md`). A lookout setup failure with the 30000ms message is this cause.

Source: S-0087 (`wip/archive/agents/S-0087.md` § Decisions); I-0067 § Remediation; S-0100 (`wip/archive/agents/S-0100.md` § Decisions); S-0120 (`wip/archive/agents/S-0120.md` § Decisions); I-0098.
