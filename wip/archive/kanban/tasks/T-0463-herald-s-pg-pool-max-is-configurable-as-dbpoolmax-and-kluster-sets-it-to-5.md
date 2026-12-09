---
id: T-0463
type: task
nature: remediation
title: Herald's pg pool max is configurable as dbPoolMax, and kluster sets it to 5
status: done
parent: S-0113
owner: bytepunx
created: 2026-12-09T05:33:22Z
updated: 2026-12-09T15:40:09Z
transitions:
  - to: ready
    at: 2026-12-09T15:36:40Z
    by: agent-S-0113
  - to: in-progress
    at: 2026-12-09T15:36:41Z
    by: agent-S-0113
  - to: done
    at: 2026-12-09T15:40:09Z
    by: agent-S-0113
stream: S-0113
tags: [herald]
touches: [herald/src/lib/pg-pool.ts, herald/src/server.ts, herald/src/purge-retention.ts, herald/spec/behavior/pg-pool.spec.ts, integration/config/authstar/herald.yaml]
after: [T-0460]
usage:
  source: log
  seconds: 208
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 19
      output: 4712
      cache_read: 1834942
      cache_write: 42853
      cost: 0.7942
---
# T-0463 Herald's pg pool max is configurable as dbPoolMax, and kluster sets it to 5

## Work

The operator chose on TH-0213 and TH-0214: each service gets a configurable pool `max`, set to 5 in kluster, and no connect retry. The cause, the shared Postgres CPU-starved by bitnami's `nano` preset, lies in kluster (I-0093), so no spec here reproduces the stall: the pool bound is the part of the fix this repository owns.

The shape is the same in each service, which keeps its own copy of `pg-pool.ts` as now:

- `src/lib/pg-pool.ts`: `PG_POOL_MAX_DEFAULT = 10`, pg's own default written out; `resolvePgPoolMax(bundle)` reads the bundle's plain config field `dbPoolMax`, answers the default when it is unset, and throws an error naming `dbPoolMax` and what it must be when it is not a whole number of 1 or more; `createPgPool(connectionString, log, { max })` passes `max` to `pg.Pool`.
- Every entrypoint that calls `createPgPool` passes `resolvePgPoolMax(bundle)`.
- `integration/config/authstar/<service>.yaml` sets `dbPoolMax: 5`, with a comment naming I-0093.
- `spec/behavior/pg-pool.spec.ts` covers the default, a set value reaching the pool, and the refusals.

It waits for T-0460, whose answered threads decide the fix. It runs beside T-0461 and T-0462: no file in common.

## Done when

- Herald's pool `max`, in its server and `purge-retention.ts`, is read from `dbPoolMax`, 10 when unset, and refused when invalid, covered by its spec.
- `integration/config/authstar/herald.yaml` sets it to 5.
- `flai test` on the paths it changed passes.

## Notes
