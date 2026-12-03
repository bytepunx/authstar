---
id: D-0117
title: "The chart hook's runner.ts does no I/O: a preflight check reaches it as a function or null in Preflight, which index.ts builds from config.json's checks"
kind: decision
sources: [S-0070, S-0069]
topics: [hook, helm, node, code, signet]
paths: [chart/hook/src/runner.ts, chart/hook/src/index.ts, chart/hook/src/rabbitmq-check.ts, chart/hook/src/policies.ts]
date: 2026-12-02
status: active
absorbed_by: ""
asked_again: []
cited: [S-0069]
---

# D-0117 The chart hook's runner.ts does no I/O: a preflight check reaches it as a function or null in Preflight, which index.ts builds from config.json's checks

`runProvisioning` in `chart/hook/src/runner.ts` runs the preflight checks, then provisions each service's bundle. It takes the checks as `Preflight`, whose `rabbitmq` is the AMQP connect function the RabbitMQ check uses (ADR-0119), or `null` when `hook.checks.rabbitmq` is off. `chart/hook/src/index.ts` wires it: `rabbitmq: checks.rabbitmq ? amqpConnect() : null`.

S-0070's narrative records under Decisions: "The check's runner takes a connect function or null (Preflight), not a boolean, so runner.ts stays free of I/O; index.ts wires amqpConnect() from hook.checks.rabbitmq." So `runner.test.ts` drives the runner with a fake connect function and no broker.

S-0069 followed it for ADR-0103's signet policy grants. Its narrative records under Decisions: "The admin client reaches the runner as an argument, null when `hook.policies.create` is off (D-0117)." Its tests drive the grants with `chart/hook/src/testing/fakeAdminClient.ts`. The runner's order is in D-0126.

A later hook story that adds a check or a step to the runner passes its I/O in the same way rather than opening a connection inside `runner.ts`.

Source: S-0070 (`wip/archive/agents/S-0070.md` § Decisions); S-0069 (`wip/archive/agents/S-0069.md` § Decisions).
