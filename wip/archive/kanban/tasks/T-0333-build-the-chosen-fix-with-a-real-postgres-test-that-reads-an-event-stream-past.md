---
id: T-0333
type: task
nature: remediation
title: Build the chosen fix with a real-Postgres test that reads an event stream past the query timeout
status: done
parent: S-0074
owner: bytepunx
created: 2026-12-04T22:50:22Z
updated: 2026-12-05T20:13:55Z
transitions:
  - to: ready
    at: 2026-12-05T20:08:22Z
    by: agent-S-0074
  - to: in-progress
    at: 2026-12-05T20:08:22Z
    by: agent-S-0074
  - to: done
    at: 2026-12-05T20:13:54Z
    by: agent-S-0074
stream: S-0074
tags: [tower, postgres]
touches: [tower/src/lib/pg-pool.ts, tower/spec/behavior/pg-pool.spec.ts, tower/spec/integration/event-stream-timeout.integration.spec.ts]
after: [T-0332]
usage:
  source: log
  seconds: 332
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 52
      output: 9712
      cache_read: 4240478
      cache_write: 59188
      cost: 1.4939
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

Before the fix, the new spec failed, but not with `Query read timeout`. The stream ended early with no error, after one of its three events (`flai test`, tier `tower-integration`, `expect(read).toEqual([1, 2, 3])` at `spec/integration/event-stream-timeout.integration.spec.ts:76`).

Why: when pg's timer fires, pg-cursor's state becomes `error`. The `readyForQuery` that pg's `sync()` brings back then sets it to `done`. The next read answers `[]`, and consequent-postgres reports the stream finished. So I-0064 is worse than it says: the activity feed would get a cut-off list, not an error. The first Done-when line holds in substance: the spec fails without the fix and passes with it.

With the fix, `flai test` passed on the three changed paths, in tiers `tower` and `tower-integration`.
