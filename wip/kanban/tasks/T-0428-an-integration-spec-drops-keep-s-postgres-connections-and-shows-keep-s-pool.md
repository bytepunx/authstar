---
id: T-0428
type: task
nature: remediation
title: An integration spec drops keep's Postgres connections and shows keep's pool logs the drop, survives it, and fails a dead query in seconds
status: done
parent: S-0101
owner: bytepunx
created: 2026-12-07T04:42:01Z
updated: 2026-12-07T23:58:01Z
transitions:
  - to: ready
    at: 2026-12-07T23:53:47Z
    by: agent-S-0101
  - to: in-progress
    at: 2026-12-07T23:53:47Z
    by: agent-S-0101
  - to: done
    at: 2026-12-07T23:58:01Z
    by: agent-S-0101
stream: S-0101
tags: [keep, postgres, testing]
touches: [keep/spec/integration/pg-connection-loss.integration.spec.ts, keep/TESTING.md]
after: [T-0426]
usage:
  source: log
  seconds: 254
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 15
      output: 3398
      cache_read: 1322009
      cache_write: 13459
      cost: 0.4247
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

- Reproduction, 2026-12-07: the spec's `beforeEach` was changed for one run to build `new pg.Pool({ connectionString })`, with no listener and no timeouts, in place of `createPgPool`. `flai test keep/spec/integration/pg-connection-loss.integration.spec.ts` then failed the `keep-integration` tier with exit 1: "Tests 5 failed | 8 passed (13)". All 5 failures were the 5 cases of this spec; the first finding was the consequent-postgres case, "condition not met within 5000 ms", since no warn line was logged for the drop. `createPgPool` was put back, and the same run passed both tiers (`keep` 20.1 s, `keep-integration` 56.8 s).
