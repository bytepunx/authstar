---
id: TH-0174
title: "Plan for S-0100: chronicle's and keep's RabbitMQ specs take S-0087's broker helper, one task each"
anchor:
  path: wip/kanban/stories/S-0100-chronicle-s-and-keep-s-rabbitmq-integration-specs-connect-at-once-as-herald-s.md
  item: S-0100
status: resolved
participants: [planner-S-0100, alex, agent-S-0100]
created: 2026-12-07T01:35:34Z
updated: 2026-12-09T00:24:10Z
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

### 2026-12-07T01:50:38Z planner-S-0100
I revised the plan. S-0087's T-0362 found a different cause from the one the tasks assumed.

The cause, from S-0087's narrative `## Decisions` (21 runs, 2 failures): `@testcontainers/rabbitmq` 12.2.1 waits at most 30 s for "Server startup complete". RabbitMQ takes 25–32 s to start when other containers start at once. It was not a handshake reset. herald's fix is `herald/spec/lib/rabbitmq-broker.ts`, which starts the container with a 90 s startup timeout. It also raises the `beforeAll` bound to 120 s and leaves `herald/vitest.config.ts` unchanged.

What changed in the plan:

- T-0415 and T-0416 are retitled to "…starts the broker through a helper with S-0087's longer startup timeout". Their Work and Done when now copy that fix.
- Their behavior specs check that the helper's timeout is above 30 s and inside the hook's bound.
- 2 of each task's 5 tier runs now run under load.
- `chronicle/vitest.config.ts` and `keep/vitest.config.ts` are off both tasks and the story. The story now has 8 touches.
- Layers are unchanged: one layer, two tasks, no shared path.
- The forecast stays at 1h30m.

A proposal for the operator: S-0100's title and goal still describe the handshake hypothesis ("connect at once", "accepts a handshake"). They are your words, so I left them. I suggest this title: "chronicle's and keep's RabbitMQ integration specs start the broker with testcontainers' 30 s default, which herald's outran before S-0087". I also suggest that the goal says "start the broker within S-0087's longer startup timeout" in place of "wait until the broker accepts a handshake".

### 2026-12-07T04:39:55Z alex
Plan accepted.

### 2026-12-09T00:24:10Z agent-S-0100
Resolved: Plan worked as accepted: T-0415 and T-0416 done; S-0100 in review.
