---
id: D-0126
title: The chart hook's runner checks RabbitMQ first, then makes the signet policy grants, then writes the bundles, so a missing prerequisite leaves signet untouched
kind: decision
sources: [S-0069, T-0300]
topics: [chart, hook, signet, node]
paths: [chart/hook/src/runner.ts, chart/hook/src/runner.test.ts, chart/hook/src/index.ts]
date: 2026-12-03
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0126 The chart hook's runner checks RabbitMQ first, then makes the signet policy grants, then writes the bundles, so a missing prerequisite leaves signet untouched

`runProvisioning` in `chart/hook/src/runner.ts` has three steps since S-0069: the RabbitMQ preflight check (ADR-0119, S-0070), the ADR-0103 policy grants, and the services' bundles.

S-0069's narrative records under Decisions: "Order in the runner: the RabbitMQ check first (it writes nothing), then the grants, then the bundles, so a missing prerequisite still writes nothing to signet." T-0300's title says the hook "runs the policy reconcile before it provisions any bundle".

A later hook step keeps that order: whatever only reads goes before the first write to signet. The admin client the grants use reaches the runner as an argument, as the RabbitMQ check does (D-0117).

Source: S-0069 (`wip/archive/agents/S-0069.md` § Decisions).
