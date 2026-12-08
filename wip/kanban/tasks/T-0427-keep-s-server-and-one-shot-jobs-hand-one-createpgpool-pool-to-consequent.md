---
id: T-0427
type: task
nature: remediation
title: Keep's server and one-shot jobs hand one createPgPool pool to consequent-postgres and end it once
status: done
parent: S-0101
owner: bytepunx
created: 2026-12-07T04:41:55Z
updated: 2026-12-07T23:57:51Z
transitions:
  - to: ready
    at: 2026-12-07T23:53:46Z
    by: agent-S-0101
  - to: in-progress
    at: 2026-12-07T23:53:47Z
    by: agent-S-0101
  - to: done
    at: 2026-12-07T23:57:51Z
    by: agent-S-0101
stream: S-0101
tags: [keep, postgres]
touches: [keep/src/server.ts, keep/src/sync-pricing.ts, keep/src/report-tenant-scope.ts]
after: [T-0426]
usage:
  source: log
  seconds: 244
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 27
      output: 188
      cache_read: 1576938
      cache_write: 25148
      cost: 0.6265
---
# T-0427 Keep's server and one-shot jobs hand one createPgPool pool to consequent-postgres and end it once

## Work

In `keep/src/server.ts`, build one pool with `createPgPool(dbConnectionString, log)` and pass it to consequent-postgres with `initialize({ pool })` instead of `{ connectionString }`. Log through a pino child logger with `component: 'pg-pool'`, since `app.log` does not exist yet at that point (D-0144). At shutdown, end the pool once yourself and drop `pgAdapters.close()`: consequent-postgres 2.1.0 leaves a pool it was given open (D-0110).

Do the same in `keep/src/sync-pricing.ts` and `keep/src/report-tenant-scope.ts`. They are the other two entry points that open Postgres through `initialize({ connectionString })`, as herald's retention purge did before S-0081.

This task waits for T-0426, which writes `createPgPool` and raises `consequent-postgres` to the version that takes a pool.

## Done when

- No file under `keep/src` calls `initialize({ connectionString })`. Each entry point passes a `createPgPool` pool and ends it once.
- Keep's behavior tier and type check pass under `flai test` on the three files.

## Notes
