---
id: D-0171
title: "Plan for S-0113: diagnose the shared Postgres's stalls, propose the fix, then bound and retry the pools: each service should have a configurable pool max and in the kluster, we should set these to 5…"
kind: answer
sources: [TH-0213]
topics: [postgres, kluster, herald, node, integration, shell, keep, tower, code, all]
paths: [integration/scripts/lib.sh, scripts/golden-path-postgres-snapshot.test.sh, scripts/test.sh, system-flow.yaml, tower/src/lib/pg-pool.ts, tower/spec/behavior/pg-pool.spec.ts, tower/spec/integration/pg-stall.integration.spec.ts, keep/src/lib/pg-pool.ts, keep/spec/behavior/pg-pool.spec.ts, keep/spec/integration/pg-stall.integration.spec.ts, herald/src/lib/pg-pool.ts, herald/spec/behavior/pg-pool.spec.ts, integration/README.md, design/issues/I-0093-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md, design/issues/summary.md]
date: 2026-12-09
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0171 Plan for S-0113: diagnose the shared Postgres's stalls, propose the fix, then bound and retry the pools: each service should have a configurable pool max and in the kluster, we should set these to 5…

The operator, bytepunx, answered TH-0213 at 2026-12-09T09:37:05Z.

What was asked:

```text
S-0113 is planned: six tasks in four layers, touches, a 2h forecast, and a cost of delay of 125 USD a week. It stays a draft for you to finalize.
```

The answer:

```text
each service should have a configurable pool max and in the kluster, we should set these to 5 - we don't need to support heavy loads here and a pool of 5 should be sufficient for our services to pass integration tests
```

Source: TH-0213.
