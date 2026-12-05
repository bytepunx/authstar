---
id: D-0138
title: "T-0332: fix for I-0064, give consequent's event-stream cursors their own 25 s bound: 1"
kind: answer
sources: [TH-0147, S-0074, T-0332, T-0333, I-0064]
topics: [tower, node, code, all]
paths: [tower/src/lib/pg-pool.ts, tower/src/server.ts, tower/spec/behavior/pg-pool.spec.ts, tower/spec/integration/event-stream-timeout.integration.spec.ts, design/tech/tech-stack.md, tower/TESTING.md, design/issues/I-0064-tower-s-4-s-pg-query-timeout-also-bounds-consequent-s-event-stream-cursors-so-a.md, design/issues/summary.md]
date: 2026-12-05
status: absorbed
absorbed_by: "design/tech/tech-stack.md#tower-keep-herald-node--event-sourced-services"
asked_again: []
cited: []
---

# D-0138 T-0332: fix for I-0064, give consequent's event-stream cursors their own 25 s bound: 1

The operator, bytepunx, answered TH-0147 at 2026-12-05T20:07:37Z with "1": build S-0074's fix for I-0064 as T-0332 proposed.

The fix: tower's `createPgPool` passes `pg.Pool` a `Client` subclass whose `query()` sets `query_timeout` to a new `PG_STREAM_TIMEOUT_MS = 25_000` on a submittable (a pg-cursor) that has none of its own. Plain queries, every actor, event, search, and contact-store read, keep `PG_QUERY_TIMEOUT_MS` = 4 s, so I-0046's bound still holds on the resolve path. 25 s sits under portcullis's 30 s default upstream timeout, so a cursor on a dead connection fails in tower before the caller gives up. The bound covers the whole cursor, not each `FETCH`. The only cursor reader in tower is `getEventStream` in `tower/src/lib/activity-feed.ts`.

Options the operator passed over:

| Option | Why not |
|--------|---------|
| A second pool with no `query_timeout` for streams | consequent-postgres 2.1.0 takes one pool for streams, actors, and search; an untimed pool drops I-0046's bound |
| A per-query timeout in consequent-postgres | Needs a release of another repository first |
| A server-side `statement_timeout` | A dead connection never answers, so it cannot replace pg's client-side timeout |
| `query_timeout` on `Cursor.prototype` | Mutates a shared module for the whole process |

No ADR: it is a tower-internal pool setting, recorded in `design/tech/tech-stack.md`'s tower paragraph.

Before the fix, the symptom was a stream that ended early with no error, not one that failed with `Query read timeout`. T-0333's spec found that pg's timer moved the cursor from error to done on the `readyForQuery` that pg's `sync()` brings back, so `getEventStreamFor` reported the stream finished. A short or truncated activity feed, not an error, is the sign of a cursor cut by the 4 s bound. `tower/spec/integration/event-stream-timeout.integration.spec.ts` reproduces it against a real Postgres: it reads a stream paused past the query timeout, and checks that a plain query still fails within 4 s. I-0064's closing reason and T-0333's Notes record this.

Source: TH-0147 (S-0074, T-0332), T-0333, I-0064 (`wip/archive/agents/S-0074.md` § Decisions).
