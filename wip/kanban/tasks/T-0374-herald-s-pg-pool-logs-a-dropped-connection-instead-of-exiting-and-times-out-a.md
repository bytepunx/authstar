---
id: T-0374
type: task
nature: remediation
title: Herald's pg pool logs a dropped connection instead of exiting, and times out a dead one
status: backlog
parent: S-0081
owner: bytepunx
created: 2026-12-05T20:14:03Z
updated: 2026-12-05T20:14:03Z
transitions: []
stream: S-0081
tags: [herald]
touches: [herald/src/lib/pg-pool.ts, herald/spec/behavior/pg-pool.spec.ts]
---
# T-0374 Herald's pg pool logs a dropped connection instead of exiting, and times out a dead one

## Work

Add `herald/src/lib/pg-pool.ts`, exporting `createPgPool(connectionString, log)`. It mirrors `tower/src/lib/pg-pool.ts` as S-0074 leaves it:

- an `'error'` listener on the pool and on each client, logging at `warn`;
- `keepAlive`, a 2 s connect timeout, and a 4 s query timeout;
- the `Client` subclass that gives consequent's event-stream cursors their own 25 s bound (`PG_STREAM_TIMEOUT_MS`, TH-0147), so herald does not bring I-0064 with it.

Herald calls no portcullis resolve path, but a query on a dead connection must still fail well inside golden-path step 5's 120 s restart wait, so the bounds stay the same. Copy the module and say in its header that it mirrors tower's. Herald and tower share no package.

Add `herald/spec/behavior/pg-pool.spec.ts`, mirroring `tower/spec/behavior/pg-pool.spec.ts`. It checks the listeners, the timeouts, and the cursor bound.

This task waits for no other task: nothing reads the module until the server is wired to it.

## Done when

- `herald/src/lib/pg-pool.ts` exports `createPgPool` with the listeners, timeouts, and cursor bound above.
- `herald/spec/behavior/pg-pool.spec.ts` passes under `flai test` on the two paths.

## Notes
