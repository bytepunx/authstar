---
id: D-0141
title: "keep's and herald's RabbitMQ testcontainer integration specs can fail once in their setup and pass on a rerun: rerun flai test before suspecting the change (I-0067, S-0087)"
kind: cause
sources: [S-0075, I-0067, S-0087, S-0100, S-0144]
topics: [testing, integration, keep, herald, chronicle, lookout, node]
paths: [keep/spec/integration/entitlement-publishing.integration.spec.ts, herald/spec/integration/rabbitmq.integration.spec.ts, herald/spec/lib/rabbitmq-broker.ts, design/issues/I-0067-herald-s-rabbitmq-integration-spec-failed-once-at-main-and-passed-six-runs-after.md, keep/spec/lib/rabbitmq-broker.ts, chronicle/spec/lib/rabbitmq-broker.ts, lookout/spec/integration/events.integration.spec.ts]
date: 2026-12-05
status: active
absorbed_by: ""
asked_again: []
cited: [S-0100]
---

# D-0141 keep's and herald's RabbitMQ testcontainer integration specs can fail once in their setup and pass on a rerun: rerun flai test before suspecting the change (I-0067, S-0087)

S-0075's first `flai test` on T-0346 failed `keep-integration`. Its narrative records under Decisions: "`entitlement-publishing.integration.spec.ts` fail in `beforeAll` (its RabbitMQ testcontainer, `app` undefined in `afterAll`); the rerun and my own run passed. Same shape as S-0087's herald RabbitMQ spec flake; not recorded separately."

The herald instance is I-0067: herald's `spec/integration/rabbitmq.integration.spec.ts` failed once at main, "which looks like a setup failure in that file", and passed the next six runs. Since S-0064 made each project's testcontainers suite a test tier, such a flaky container start can stop a close-out.

S-0087 found the cause and fixed herald: `@testcontainers/rabbitmq`'s 30 s startup timeout, crossed on a loaded host, now 90 s through `herald/spec/lib/rabbitmq-broker.ts` (D-0152). I-0067 is closed. S-0100 (accepted 2026-12-16) gave keep and chronicle the same 90 s helper, `spec/lib/rabbitmq-broker.ts` in each.

So on a main that has S-0100, a RabbitMQ setup failure in herald's, keep's, or chronicle's integration spec is not this flake: look at the change. lookout's integration spec still starts the broker on the 30 s default (D-0152): when it fails in its setup with `Log message "Server startup complete" not received after 30000ms`, on a change that does not touch publishing, rerun the tier before changing code for it.

S-0100's close-outs met another keep-integration flake, in `boot-warm-pg-loss.integration.spec.ts`, and reran on this entry's advice; that cause is I-0095 (D-0181).

S-0144 (accepted 2026-12-22) met the lookout case: a run of the integration suite "under the concurrent kluster deploy failed lookout-integration in its beforeAll (app undefined)", and "the run on a quiet host passed all five tiers". A kluster deploy loads the host enough to cause it, so run the integration tiers again once the deploy is done before suspecting the change. Its agent named the issue I-0117, which was then on S-0114's branch only.

Source: S-0075 (`wip/archive/agents/S-0075.md` § Decisions); I-0067; S-0087; S-0100 (`wip/archive/agents/S-0100.md` § Decisions); S-0144 (`wip/archive/agents/S-0144.md` § Decisions).
