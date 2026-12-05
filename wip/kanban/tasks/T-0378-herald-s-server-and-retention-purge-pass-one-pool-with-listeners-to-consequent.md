---
id: T-0378
type: task
nature: remediation
title: Herald's server and retention purge pass one pool with listeners to consequent-postgres 2.1.0, and boot through bootConsequent
status: backlog
parent: S-0081
owner: bytepunx
created: 2026-12-05T20:14:19Z
updated: 2026-12-05T20:14:19Z
transitions: []
stream: S-0081
tags: [herald]
touches: [herald/package.json, herald/package-lock.json, herald/src/server.ts, herald/src/purge-retention.ts, herald/spec/integration/pg-connection-loss.integration.spec.ts]
after: [T-0374, T-0376]
---
# T-0378 Herald's server and retention purge pass one pool with listeners to consequent-postgres 2.1.0, and boot through bootConsequent

## Work

Raise herald's `consequent-postgres` to `^2.1.0`, which takes `initialize({ pool })`, and add `pg` as a direct dependency, as tower did in S-0049. Update `herald/package-lock.json` with `npm install` in `herald/`.

In `herald/src/server.ts`, build one pool with `createPgPool` and hand it to consequent-postgres with `initialize({ pool })`. Replace the direct `initializeConsequent` and `seedBuiltInTemplates` calls with `bootConsequent`, giving it a factory that builds the adapters from that pool and a fresh consequent on each attempt. Do the same pool change in `herald/src/purge-retention.ts`, which builds consequent-postgres from a connection string too; it seeds nothing, so it needs no retry.

Add `herald/spec/integration/pg-connection-loss.integration.spec.ts`, mirroring `tower/spec/integration/pg-connection-loss.integration.spec.ts`: against a testcontainers Postgres, `pg_terminate_backend` herald's connections, and show that the pool logs the loss and the next query succeeds, where a plain `pg.Pool` raises the uncaught `'error'`.

It waits for T-0374, whose `createPgPool` it calls, and T-0376, whose `bootConsequent` it calls.

## Done when

- `herald/src/server.ts` and `herald/src/purge-retention.ts` open no pool but `createPgPool`'s, and the server boots through `bootConsequent`.
- `pg-connection-loss.integration.spec.ts` passes, and the behavior and integration tiers pass under `flai test` on the changed paths.

## Notes
