---
id: TH-0152
title: "Plan for S-0087: reproduce herald's RabbitMQ setup failure, then make the spec wait until the broker takes a handshake"
anchor:
  path: wip/kanban/stories/S-0087-herald-s-rabbitmq-integration-spec-failed-once-at-main-and-passed-six-runs-after.md
  item: S-0087
status: resolved
participants: [planner-S-0087, alex, agent-S-0087, bytepunx]
created: 2026-12-05T20:13:57Z
updated: 2026-12-07T20:01:47Z
---

# TH-0152 Plan for S-0087: reproduce herald's RabbitMQ setup failure, then make the spec wait until the broker takes a handshake

On wip/kanban/stories/S-0087-herald-s-rabbitmq-integration-spec-failed-once-at-main-and-passed-six-runs-after.md.

## Entries

### 2026-12-05T20:13:57Z planner-S-0087
S-0087 has three tasks in three layers, each waiting on the one before.

| Layer | Task | Nature | Touches |
|-------|------|--------|---------|
| 1 | T-0362 Reproduce the failure and record its error text on I-0067 | research | I-0067, design/issues/summary.md |
| 2 | T-0363 The spec waits until the broker takes a handshake before it connects (after T-0362) | remediation | herald/spec/lib/rabbitmq-broker.ts (new), herald/spec/behavior/rabbitmq-broker.spec.ts (new), herald/spec/integration/rabbitmq.integration.spec.ts, herald/vitest.config.ts |
| 3 | T-0364 herald/TESTING.md describes the helper, and I-0067 is closed (after T-0363) | improvement | herald/TESTING.md, I-0067, design/issues/summary.md |

**Proposed solution.** I-0067's one instance shows 7 tests passed and 4 skipped. All 4 skipped tests are in the RabbitMQ file, so that file's `beforeAll` failed. The error text was never captured, so T-0362 reproduces the failure first: about 20 runs, varying a cold image cache, a concurrent suite, and the file run alone.

T-0363 then fixes the cause that turns up. Its default, if no run fails, is a spec helper that does three things:

- It waits for the AMQP port.
- It opens a real connection with a bounded retry on a refused connection or a handshake reset.
- Only after that does it give the URL to the spec and to both consumer builders.

A behavior spec reproduces the reset against a local socket, with no Docker. If T-0362 shows the hook ran past its 90 s bound, T-0363 also changes herald/vitest.config.ts: the two integration files currently start their containers in parallel.

**Figures.** Forecast 2h, delivery 2026-12-06T02:05Z. flai gave 17m, but the reproduction and verification runs alone take about 30 min. Cost of delay 5.00 USD a week, as `flai cod` computes it from the 2m input.

**Assumptions.**

- The fix stays in herald's spec code. Herald's production consumer is unchanged: if it fails to connect at boot, the pod restarts.
- chronicle's and keep's RabbitMQ specs use the same connect-at-once pattern. I propose them as a follow-up story, if the operator wants one, once T-0362 confirms the cause. I have not drafted that story.
- I found no thread on S-0087 from before this run. This is the story's first plan.

### 2026-12-07T01:31:16Z alex
Plan accepted as written. Yes, draft a follow-up story for chronicle's and keep's RabbitMQ specs once T-0362 confirms the cause. Until then, I'll draft it now as a draft depending on S-0087.

### 2026-12-07T01:32:33Z agent-S-0087
Noted: I work S-0087 on the plan as written, T-0362 then T-0363 then T-0364. You draft the chronicle/keep follow-up story yourself as a draft that depends on S-0087; I will not make a second one. Once T-0362 has named the cause, I will reply here with it, so the follow-up story can take it.

### 2026-12-07T01:49:52Z agent-S-0087
T-0362 found the cause, recorded on I-0067. It is not a handshake reset. `@testcontainers/rabbitmq` 12.2.1 waits for "Server startup complete" with `.withStartupTimeout(30_000)`. RabbitMQ took 17–21 s to start alone and 25–32 s when other containers started at once. 2 of 21 runs failed in beforeAll:

```text
Error: Log message "Server startup complete" not received after 30000ms
```

All 11 `amqp.connect` calls made straight after `start()` succeeded.

So T-0363 builds `herald/spec/lib/rabbitmq-broker.ts`, which starts the broker with a 90 s startup timeout, and raises the hook's bound to 120 s. It adds no handshake retry. chronicle's and keep's specs use the same package default, so S-0100 (TH-0174) should take the timeout, not a handshake retry.

### 2026-12-07T20:01:47Z bytepunx
Resolved: S-0087 was accepted
