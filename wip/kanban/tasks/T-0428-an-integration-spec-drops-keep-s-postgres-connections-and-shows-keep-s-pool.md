---
id: T-0428
type: task
nature: remediation
title: An integration spec drops keep's Postgres connections and shows keep's pool logs the drop, survives it, and fails a dead query in seconds
status: backlog
parent: S-0101
owner: bytepunx
created: 2026-12-07T04:42:01Z
updated: 2026-12-07T04:42:01Z
transitions: []
stream: S-0101
tags: [keep, postgres, testing]
touches: [keep/spec/integration/pg-connection-loss.integration.spec.ts, keep/TESTING.md]
after: [T-0426]
---
# T-0428 An integration spec drops keep's Postgres connections and shows keep's pool logs the drop, survives it, and fails a dead query in seconds

## Work

Copy `herald/spec/integration/pg-connection-loss.integration.spec.ts` to `keep/spec/integration/pg-connection-loss.integration.spec.ts` and adapt it to keep. Against a real Postgres from testcontainers, end the pool's backends with `pg_terminate_backend` from a second connection. Include a case that drops a connection consequent-postgres holds after `initialize({ pool })`. Show that the drop is logged at `warn`, no uncaught exception is raised, and the next query opens a fresh connection. Also show that a query that outlives `PG_QUERY_TIMEOUT_MS` fails within the bound rather than hanging. Check once that a plain `pg.Pool` raises the uncaught error, so that the spec reproduces I-0079, and record that run in the task's Notes.

Add a section to `keep/TESTING.md` for I-0079, as herald's TESTING.md has for I-0057: the cause, the fix, and the specs that cover it, with their case counts.

This task waits for T-0426, which writes `createPgPool`. It runs alongside the wiring task, since they change no file in common.

## Done when

- The spec passes under `flai test keep/spec/integration/pg-connection-loss.integration.spec.ts`.
- The task's Notes record that the same cases fail against a plain `pg.Pool`.
- `keep/TESTING.md` records I-0079's cause, fix, and specs.

## Notes
