---
id: D-0141
title: "keep's and herald's RabbitMQ testcontainer integration specs can fail once in their setup and pass on a rerun: rerun flai test before suspecting the change (I-0067, S-0087)"
kind: cause
sources: [S-0075, I-0067, S-0087]
topics: [testing, integration, keep, herald, node]
paths: [keep/spec/integration/entitlement-publishing.integration.spec.ts, herald/spec/integration/rabbitmq.integration.spec.ts, design/issues/I-0067-herald-s-rabbitmq-integration-spec-failed-once-at-main-and-passed-six-runs-after.md]
date: 2026-12-05
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0141 keep's and herald's RabbitMQ testcontainer integration specs can fail once in their setup and pass on a rerun: rerun flai test before suspecting the change (I-0067, S-0087)

S-0075's first `flai test` on T-0346 failed `keep-integration`. Its narrative records under Decisions: "`entitlement-publishing.integration.spec.ts` fail in `beforeAll` (its RabbitMQ testcontainer, `app` undefined in `afterAll`); the rerun and my own run passed. Same shape as S-0087's herald RabbitMQ spec flake; not recorded separately."

The herald instance is I-0067: herald's `spec/integration/rabbitmq.integration.spec.ts` failed once at main, "which looks like a setup failure in that file", and passed the next six runs. Since S-0064 made each project's testcontainers suite a test tier, such a flaky container start can stop a close-out. S-0087 remediates I-0067 and is a draft in the backlog.

So when a RabbitMQ integration spec in keep or herald fails in its setup on a change that does not touch publishing, rerun the tier before changing code for it, and record the instance on I-0067.

Source: S-0075 (`wip/archive/agents/S-0075.md` § Decisions); I-0067; S-0087.
