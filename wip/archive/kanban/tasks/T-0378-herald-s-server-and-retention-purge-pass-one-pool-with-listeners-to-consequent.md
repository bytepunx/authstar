---
id: T-0378
type: task
nature: remediation
title: Herald's server and retention purge pass one pool with listeners to consequent-postgres 2.1.0, and boot through bootConsequent
status: done
parent: S-0081
owner: bytepunx
created: 2026-12-05T20:14:19Z
updated: 2026-12-06T07:31:32Z
transitions:
  - to: ready
    at: 2026-12-06T07:29:18Z
    by: agent-S-0081
  - to: in-progress
    at: 2026-12-06T07:29:18Z
    by: agent-S-0081
  - to: done
    at: 2026-12-06T07:31:32Z
    by: agent-S-0081
stream: S-0081
tags: [herald]
touches: [herald/src/server.ts, herald/src/purge-retention.ts, herald/spec/integration/pg-connection-loss.integration.spec.ts, herald/spec/behavior/boot-consequent.spec.ts, herald/src/lib/boot-consequent.ts]
after: [T-0374, T-0376]
usage:
  source: log
  seconds: 134
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 36
      output: 9087
      cache_read: 2738815
      cache_write: 44850
      cost: 1.0466
---
# T-0378 Herald's server and retention purge pass one pool with listeners to consequent-postgres 2.1.0, and boot through bootConsequent

## Work

T-0374 raises herald's `consequent-postgres` to `^2.1.0`, which takes `initialize({ pool })`, and adds `pg` as a direct dependency.

In `herald/src/server.ts`, build one pool with `createPgPool` and hand it to consequent-postgres with `initialize({ pool })`. Replace the direct `initializeConsequent` and `seedBuiltInTemplates` calls with `bootConsequent`, giving it a factory that builds the adapters from that pool and a fresh consequent on each attempt. Do the same pool change in `herald/src/purge-retention.ts`, which builds consequent-postgres from a connection string too; it seeds nothing, so it needs no retry.

Add `herald/spec/integration/pg-connection-loss.integration.spec.ts`, mirroring `tower/spec/integration/pg-connection-loss.integration.spec.ts`: against a testcontainers Postgres, `pg_terminate_backend` herald's connections, and show that the pool logs the loss and the next query succeeds, where a plain `pg.Pool` raises the uncaught `'error'`.

It waits for T-0374, whose `createPgPool` it calls, and T-0376, whose `bootConsequent` it calls.

## Done when

- `herald/src/server.ts` and `herald/src/purge-retention.ts` open no pool but `createPgPool`'s, and the server boots through `bootConsequent`.
- `pg-connection-loss.integration.spec.ts` passes, and the behavior and integration tiers pass under `flai test` on the changed paths.

## Notes
