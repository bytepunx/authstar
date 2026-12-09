---
id: D-0141
title: "keep's and herald's RabbitMQ testcontainer integration specs can fail once in their setup and pass on a rerun: rerun flai test before suspecting the change (I-0067, S-0087)"
kind: cause
sources: [S-0075, I-0067, S-0087, S-0100]
topics: [testing, integration, keep, herald, chronicle, node]
paths: [keep/spec/integration/entitlement-publishing.integration.spec.ts, herald/spec/integration/rabbitmq.integration.spec.ts, herald/spec/lib/rabbitmq-broker.ts, design/issues/I-0067-herald-s-rabbitmq-integration-spec-failed-once-at-main-and-passed-six-runs-after.md]
date: 2026-12-05
status: active
absorbed_by: ""
asked_again: []
cited: [S-0100]
---

# D-0141 keep's and herald's RabbitMQ testcontainer integration specs can fail once in their setup and pass on a rerun: rerun flai test before suspecting the change (I-0067, S-0087)

S-0075's first `flai test` on T-0346 failed `keep-integration`. Its narrative records under Decisions: "`entitlement-publishing.integration.spec.ts` fail in `beforeAll` (its RabbitMQ testcontainer, `app` undefined in `afterAll`); the rerun and my own run passed. Same shape as S-0087's herald RabbitMQ spec flake; not recorded separately."

The herald instance is I-0067: herald's `spec/integration/rabbitmq.integration.spec.ts` failed once at main, "which looks like a setup failure in that file", and passed the next six runs. Since S-0064 made each project's testcontainers suite a test tier, such a flaky container start can stop a close-out.

S-0087 found the cause and fixed herald: `@testcontainers/rabbitmq`'s 30 s startup timeout, crossed on a loaded host, now 90 s through `herald/spec/lib/rabbitmq-broker.ts` (D-0152). I-0067 is closed. keep's and chronicle's specs still use the 30 s default until S-0100 lands.

So when keep's or chronicle's RabbitMQ integration spec fails in its setup with `Log message "Server startup complete" not received after 30000ms`, on a change that does not touch publishing, rerun the tier before changing code for it. A herald RabbitMQ setup failure after S-0087 is not this flake: look at the change.

Source: S-0075 (`wip/archive/agents/S-0075.md` § Decisions); I-0067; S-0087; S-0100.
