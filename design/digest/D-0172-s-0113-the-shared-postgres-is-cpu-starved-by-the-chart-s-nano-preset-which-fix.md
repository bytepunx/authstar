---
id: D-0172
title: "S-0113: the shared Postgres is CPU-starved by the chart's nano preset; which fix to build: why does kluster control the size of the postgres instance used in authstar's setup and configuration in its…"
kind: answer
sources: [TH-0214]
topics: [postgres, kluster, herald, node, integration, shell, keep, tower, code, all]
paths: [integration/scripts/lib.sh, scripts/golden-path-postgres-snapshot.test.sh, scripts/test.sh, system-flow.yaml, tower/src/lib/pg-pool.ts, tower/spec/behavior/pg-pool.spec.ts, tower/spec/integration/pg-stall.integration.spec.ts, keep/src/lib/pg-pool.ts, keep/spec/behavior/pg-pool.spec.ts, keep/spec/integration/pg-stall.integration.spec.ts, herald/src/lib/pg-pool.ts, herald/spec/behavior/pg-pool.spec.ts, integration/README.md, design/issues/I-0093-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md, design/issues/summary.md]
date: 2026-12-09
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0172 S-0113: the shared Postgres is CPU-starved by the chart's nano preset; which fix to build: why does kluster control the size of the postgres instance used in authstar's setup and configuration in its…

The operator, bytepunx, answered TH-0214 at 2026-12-09T15:34:44Z.

What was asked:

```text
The cause of I-0093 is CPU starvation. kluster's Postgres addon (`~/git/bytepunx/kluster/kluster-lib/addon/postgres.go`) sets no resources, so bitnami/postgresql 18.8.13 applies its default `primary.resourcesPreset: nano`: **150m CPU and 192Mi limits**, 100m CPU requested. A local probe of postgres:18.7 under those limits (pgbench, 30 s each) gave:
```

The answer:

```text
why does kluster control the size of the postgres instance used in authstar's setup and configuration in its own chart?
```

Source: TH-0214.
