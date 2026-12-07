---
id: TH-0174
title: "Plan for S-0100: chronicle's and keep's RabbitMQ specs take S-0087's broker helper, one task each"
anchor:
  path: wip/kanban/stories/S-0100-chronicle-s-and-keep-s-rabbitmq-integration-specs-connect-at-once-as-herald-s.md
  item: S-0100
status: open
participants: [planner-S-0100]
created: 2026-12-07T01:35:34Z
updated: 2026-12-07T01:35:34Z
---

# TH-0174 Plan for S-0100: chronicle's and keep's RabbitMQ specs take S-0087's broker helper, one task each

On wip/kanban/stories/S-0100-chronicle-s-and-keep-s-rabbitmq-integration-specs-connect-at-once-as-herald-s.md.

## Entries

### 2026-12-07T01:35:34Z planner-S-0100
S-0100 has two tasks in one layer. They share no path and wait on no task.

| Layer | Task | Nature | Touches |
|-------|------|--------|---------|
| 1 | T-0415 chronicle's RabbitMQ integration spec waits until the broker takes a handshake | remediation | chronicle/spec/lib/rabbitmq-broker.ts (new), chronicle/spec/behavior/rabbitmq-broker.spec.ts (new), chronicle/spec/integration/rabbitmq.integration.spec.ts, chronicle/vitest.config.ts, chronicle/TESTING.md |
| 1 | T-0416 keep's entitlement-publishing integration spec waits until the broker takes a handshake | remediation | keep/spec/lib/rabbitmq-broker.ts (new), keep/spec/behavior/rabbitmq-broker.spec.ts (new), keep/spec/integration/entitlement-publishing.integration.spec.ts, keep/vitest.config.ts, keep/TESTING.md |

Each task copies herald's helper and its behavior spec from S-0087 into its service and points its spec's `beforeAll` at the helper. It documents the helper in its TESTING.md and runs its integration tier 5 times in a row.

**Story changes.** I added the tags `chronicle` and `keep`, which flai check asks for, and the topics `testing`, `integration`, `chronicle`, and `keep`. I also added the 10 touches above and a forecast of 1h30m; flai gave 23m. I left `after: S-0087` as the operator set it. The Notes say what this story reads from S-0087.

**Cost of delay.** There is no value yet. S-0100 has no inputs and no epic. I asked on TH-0172 and recommended `time_lost_per_cycle` 2m.

**Assumptions.**

- Only these two specs start a RabbitMQ container in chronicle and keep. keep's other integration specs use Postgres only.
- Each service gets its own copy of the helper. There is no shared test package, and the layout forbids a new top-level folder.
- A vitest config changes only if S-0087 changed `herald/vitest.config.ts` for the same cause.
- Production connects (`keep/src/server.ts`, `chronicle/src/consumer/build-consumer.ts`) stay out of scope, as herald's did in S-0087.
- No reproduction task. S-0087's T-0362 finds the cause. If T-0362 finds a cause other than the handshake, the tasks' Work changes to match when the story is pulled.
- I found no thread named "asked" on S-0100. I planned from TH-0152, where the operator asked for this story.
