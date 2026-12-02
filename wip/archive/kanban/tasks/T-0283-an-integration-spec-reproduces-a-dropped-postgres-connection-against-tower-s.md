---
id: T-0283
type: task
nature: remediation
title: An integration spec reproduces a dropped Postgres connection against tower's pool
status: done
parent: S-0049
owner: alex
created: 2026-11-29T12:13:07Z
updated: 2026-11-29T12:17:48Z
transitions:
  - to: ready
    at: 2026-11-29T12:15:19Z
    by: agent-S-0049
  - to: in-progress
    at: 2026-11-29T12:15:19Z
    by: agent-S-0049
  - to: done
    at: 2026-11-29T12:17:48Z
    by: agent-S-0049
stream: S-0049
tags: [tower]
touches: [tower/spec/integration/pg-connection-loss.integration.spec.ts, tower/TESTING.md]
after: [T-0193]
usage:
  source: log
  seconds: 149
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 25
      output: 6068
      cache_read: 1557553
      cache_write: 36373
      cost: 0.7095
---
# T-0283 An integration spec reproduces a dropped Postgres connection against tower's pool

## Work

Add `tower/spec/integration/pg-connection-loss.integration.spec.ts`, against a real Postgres in testcontainers, as the other integration specs start one. It reproduces I-0046:

- Build a pool with `createPgPool`, check a client out and back so the pool holds an idle client, then end that backend from a second connection with `pg_terminate_backend`. The pool's `'error'` is logged at `warn`, and the process does not get an uncaught exception (listen on `process` for `uncaughtException` during the test and assert none came).
- The same with a client checked out when its backend is terminated.
- After the drop, a new query on the pool succeeds: the pool opened a fresh connection.
- A query that outlives the query timeout (`SELECT pg_sleep(...)` longer than it) fails with a timeout error within the bound, not after it.

Show the first case fails without the fix: run it against a plain `new Pool` and note in the task's Notes that it raised the unhandled `'error'`.

List the new spec in `tower/TESTING.md` where the integration specs are described.

Waits for T-0193, which adds `createPgPool`.

## Done when

- The spec passes under `flai test tower/spec/integration/pg-connection-loss.integration.spec.ts`, or, where no tier runs integration specs (S-0064), under `npm run test:integration` in `tower/` with the output's summary quoted in Notes.
- `tower/TESTING.md` names it.

## Notes
