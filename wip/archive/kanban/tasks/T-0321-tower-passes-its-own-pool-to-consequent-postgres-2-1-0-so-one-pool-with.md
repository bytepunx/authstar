---
id: T-0321
type: task
nature: remediation
title: Tower passes its own pool to consequent-postgres 2.1.0, so one pool with listeners serves both
status: done
parent: S-0049
owner: alex
created: 2026-12-02T17:13:29Z
updated: 2026-12-02T17:18:37Z
transitions:
  - to: ready
    at: 2026-12-02T17:13:36Z
    by: agent-S-0049
  - to: in-progress
    at: 2026-12-02T17:13:36Z
    by: agent-S-0049
  - to: done
    at: 2026-12-02T17:18:37Z
    by: agent-S-0049
stream: S-0049
tags: [tower]
touches: [tower/package.json, tower/package-lock.json, tower/src/server.ts, tower/spec/integration/pg-connection-loss.integration.spec.ts, tower/spec/integration/readiness.integration.spec.ts]
usage:
  source: log
  seconds: 301
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 50
      output: 10677
      cache_read: 4267948
      cache_write: 87938
      cost: 1.7474
---
# T-0321 Tower passes its own pool to consequent-postgres 2.1.0, so one pool with listeners serves both

## Work

TH-0089 answered option 1: the operator published consequent-postgres 2.1.0, whose `initialize` takes `pool`, a pool the caller owns (its `close()` leaves that pool open).

- Bump `consequent-postgres` to `^2.1.0` in `tower/package.json` and `tower/package-lock.json` with npm in `tower/`.
- In `tower/src/server.ts`, pass tower's `createPgPool` pool to `initializePostgresAdapters({ pool: pgPool })`, so one pool, with its `'error'` listeners and timeouts, serves the contact store and consequent. Keep the shutdown ending that pool once: `pgAdapters.close()` no longer ends it, `pgPool.end()` does. Update the comment above the readiness check, which says consequent's check reads consequent-postgres's own pool.
- In `tower/spec/integration/pg-connection-loss.integration.spec.ts`, add a case: consequent-postgres adapters built with `initialize({ pool })` on a `createPgPool` pool; a connection of theirs is dropped with `pg_terminate_backend`; it is logged at `warn`, no uncaught exception comes, and the next `adapters.client` query succeeds.
- `tower/spec/integration/readiness.integration.spec.ts` says it is wired as `server.ts` wires it, with consequent-postgres's own pool: wire it the same way as `server.ts` now does.

Waits for no task: T-0193, T-0282, and T-0283 are done.

## Done when

- tower depends on consequent-postgres `^2.1.0`, and the lockfile resolves 2.1.0.
- `server.ts` passes its pool to consequent-postgres.
- `flai test` on the changed paths passes, and both integration specs pass under `npx vitest run spec/integration/<spec>` in `tower/` (no tier runs them yet, S-0064).

## Notes
