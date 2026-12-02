---
id: T-0282
type: task
nature: remediation
title: Tower's server builds its contacts pool with createPgPool
status: done
parent: S-0049
owner: alex
created: 2026-11-29T12:13:07Z
updated: 2026-11-29T12:17:46Z
transitions:
  - to: ready
    at: 2026-11-29T12:15:19Z
    by: agent-S-0049
  - to: in-progress
    at: 2026-11-29T12:15:19Z
    by: agent-S-0049
  - to: done
    at: 2026-11-29T12:17:46Z
    by: agent-S-0049
stream: S-0049
tags: [tower]
touches: [tower/src/server.ts]
after: [T-0193]
usage:
  source: log
  seconds: 147
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 11
      output: 2792
      cache_read: 716602
      cache_write: 16735
      cost: 0.3264
---
# T-0282 Tower's server builds its contacts pool with createPgPool

## Work

In `tower/src/server.ts`, replace `new Pool({ connectionString: dbConnectionString })` with `createPgPool(dbConnectionString, log)` from `tower/src/lib/pg-pool.ts`, giving it a pino child logger with `component: 'pg-pool'` at `LOG_LEVEL`, as the entitlement consumer's logger is built. Remove the `Pool` import from `pg` if nothing else uses it.

Waits for T-0193, which adds `createPgPool`.

consequent-postgres's own pool is not changed here: where its fix lands waits on TH-0089, and a task is written for it once that is answered.

## Done when

- `server.ts` builds tower's contacts pool with `createPgPool`.
- `flai test tower/src/server.ts` passes.

## Notes
