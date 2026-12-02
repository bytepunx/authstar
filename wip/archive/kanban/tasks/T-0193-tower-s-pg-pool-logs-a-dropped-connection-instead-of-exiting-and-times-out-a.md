---
id: T-0193
type: task
nature: remediation
title: Tower's pg pool logs a dropped connection instead of exiting, and times out a dead one
status: done
parent: S-0049
owner: bytepunx
created: 2026-11-27T23:38:02Z
updated: 2026-11-29T12:15:11Z
transitions:
  - to: ready
    at: 2026-11-29T12:13:13Z
    by: agent-S-0049
  - to: in-progress
    at: 2026-11-29T12:13:13Z
    by: agent-S-0049
  - to: done
    at: 2026-11-29T12:15:11Z
    by: agent-S-0049
stream: S-0049
tags: [tower]
touches: [tower/src/lib/pg-pool.ts, tower/spec/behavior/pg-pool.spec.ts]
usage:
  source: log
  seconds: 118
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 28
      output: 6954
      cache_read: 1785034
      cache_write: 41685
      cost: 0.8132
---
# T-0193 Tower's pg pool logs a dropped connection instead of exiting, and times out a dead one

## Work

Add `tower/src/lib/pg-pool.ts`, exporting `createPgPool(connectionString, log)`, which returns a `pg` `Pool` that survives a dropped connection (I-0046):

- An `'error'` listener on the pool. It logs the error at `warn` with the `pino` logger it is given, and does not throw or exit. pg-pool has already removed the broken client from the pool (`logging.md`: a recoverable error does not exit).
- A `'connect'` listener that adds an `'error'` listener to each client. A client that is checked out when its connection drops then logs the error instead of throwing `Unhandled 'error' event`.
- `keepAlive: true`, a `connectionTimeoutMillis`, an `idleTimeoutMillis`, and a `query_timeout`. A query on a dead connection then fails within seconds, not after the 90 s I-0046 saw. Name each value as a constant, with a comment saying why it was chosen. Make the timeouts shorter than portcullis's identity-resolution timeout, so that tower answers an error before portcullis gives up.

Cover it in `tower/spec/behavior/pg-pool.spec.ts`:

- The pool carries the options.
- An `'error'` emitted on the pool is logged at `warn`, and nothing throws.
- An `'error'` emitted on a connected client is logged at `warn`, and nothing throws.

Use a fake client or `pool.emit`. No database is needed. This task waits for no other: `server.ts` starts using the module in a later task.

## Done when

- `createPgPool` exists with the listeners and options above.
- `tower/spec/behavior/pg-pool.spec.ts` passes under `flai test tower/src/lib/pg-pool.ts tower/spec/behavior/pg-pool.spec.ts`.
- The module is not yet wired into `server.ts`.

## Notes
