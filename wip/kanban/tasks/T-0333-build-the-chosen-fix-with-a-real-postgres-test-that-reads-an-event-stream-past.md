---
id: T-0333
type: task
nature: remediation
title: Build the chosen fix with a real-Postgres test that reads an event stream past the query timeout
status: in-progress
parent: S-0074
owner: bytepunx
created: 2026-12-04T22:50:22Z
updated: 2026-12-05T20:08:22Z
transitions:
  - to: ready
    at: 2026-12-05T20:08:22Z
    by: agent-S-0074
  - to: in-progress
    at: 2026-12-05T20:08:22Z
    by: agent-S-0074
stream: S-0074
tags: [tower, postgres]
touches: [tower/src/lib/pg-pool.ts, tower/src/server.ts, tower/spec/behavior/pg-pool.spec.ts, tower/spec/integration/event-stream-timeout.integration.spec.ts]
after: [T-0332]
---
# T-0333 Build the chosen fix with a real-Postgres test that reads an event stream past the query timeout

## Work

This task waits for T-0332, because it builds the fix that T-0332 chose and the operator answered on its thread.

Write `tower/spec/integration/event-stream-timeout.integration.spec.ts` against a testcontainers Postgres, as `tower/spec/integration/pg-connection-loss.integration.spec.ts` does. Wire consequent-postgres the way `tower/src/server.ts` does. Read an event stream through it that stays open longer than `PG_QUERY_TIMEOUT_MS`, for example by pausing between rows rather than seeding enough events to take 4 s. Run the spec before the fix and record in the task's Notes that it fails with `Query read timeout`.

Then build the fix in `tower/src/lib/pg-pool.ts`, and in `tower/src/server.ts` where the pool reaches consequent-postgres. Keep I-0046's bound: a plain query on a dead or stalled connection still fails within `PG_QUERY_TIMEOUT_MS`. Update `tower/spec/behavior/pg-pool.spec.ts` for any change to the pool's options or exports.

## Done when

- The new integration spec fails with `Query read timeout` without the fix and passes with it.
- The integration spec and `pg-connection-loss.integration.spec.ts` show that a plain query that outlives `PG_QUERY_TIMEOUT_MS` still fails within that bound.
- `flai test` passes on the changed paths.

## Notes
