---
id: D-0171
title: "Plan for S-0113: diagnose the shared Postgres's stalls, propose the fix, then bound and retry the pools: each service should have a configurable pool max and in the kluster, we should set these to 5…"
kind: answer
sources: [TH-0213, S-0113, I-0093]
topics: [postgres, kluster, tower, keep, herald, node, integration, configuration]
paths: [tower/src/lib/pg-pool.ts, keep/src/lib/pg-pool.ts, herald/src/lib/pg-pool.ts, tower/src/server.ts, keep/src/server.ts, herald/src/server.ts, integration/config/authstar/tower.yaml, integration/config/authstar/keep.yaml, integration/config/authstar/herald.yaml, integration/README.md, docs/operators/install.md]
date: 2026-12-09
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0171 Plan for S-0113: diagnose the shared Postgres's stalls, propose the fix, then bound and retry the pools: each service should have a configurable pool max and in the kluster, we should set these to 5…

Tower, keep, and herald each size their pg pool from the bundle config field `dbPoolMax`, 10 when unset, and the kluster sets it to 5 in `integration/config/authstar/{tower,keep,herald}.yaml`. There is no connect retry.

S-0113's planner drafted bounded pools plus a connect retried within the caller's budget, to fix I-0093's Postgres timeouts. The operator, bytepunx, answered TH-0213 at 2026-12-09T09:37:05Z:

```text
each service should have a configurable pool max and in the kluster, we should set these to 5 - we don't need to support heavy loads here and a pool of 5 should be sufficient for our services to pass integration tests
```

S-0113's narrative records under Decisions: "The fix is the bundle config field dbPoolMax in tower, keep, and herald, 10 when unset, 5 in integration/config/authstar/*.yaml. The planner's connect retry and pg-stall integration specs are dropped: the operator did not ask for them, and code-quality.md says not to hide a fault with retries."

A service refuses to start on a `dbPoolMax` that is not a whole number of 1 or more, and the value bounds its server's pool and each of its CronJobs'. At 5, one namespace opens at most 15 connections, plus 5 while a keep or herald CronJob runs, so six namespaces stay under Postgres's `max_connections` of 100. `docs/operators/install.md` documents the setting, and `integration/README.md` § The shared Postgres's connection budget gives the budget.

So a story that adds a pg pool to a service, or a CronJob that opens one, reads `dbPoolMax` as these do, and the kluster's value stays 5 unless the operator says otherwise.

Source: TH-0213, S-0113 (`wip/archive/agents/S-0113.md` § Decisions), I-0093.
