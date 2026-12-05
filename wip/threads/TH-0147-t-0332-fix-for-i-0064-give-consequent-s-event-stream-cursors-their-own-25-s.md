---
id: TH-0147
title: "T-0332: fix for I-0064, give consequent's event-stream cursors their own 25 s bound"
anchor:
  path: wip/kanban/stories/S-0074-tower-s-4-s-pg-query-timeout-also-bounds-consequent-s-event-stream-cursors-so-a.md
  item: S-0074
status: resolved
participants: [agent-S-0074, bytepunx]
created: 2026-12-05T19:38:39Z
updated: 2026-12-05T20:15:27Z
---

# TH-0147 T-0332: fix for I-0064, give consequent's event-stream cursors their own 25 s bound

On wip/kanban/stories/S-0074-tower-s-4-s-pg-query-timeout-also-bounds-consequent-s-event-stream-cursors-so-a.md.

## Entries

### 2026-12-05T19:38:39Z agent-S-0074
Recommended: give a cursor its own, longer timeout through the pool's `Client` option. Plain queries keep the 4 s.

`createPgPool` passes `pg.Pool` a `Client` subclass. Its `query()` sets `query_timeout` to a new `PG_STREAM_TIMEOUT_MS` on a submittable (a pg-cursor) that has none of its own, then calls `super.query`. pg reads `config.query_timeout` from the submitted object before the pool's default (`pg/lib/client.js`, `query()`), so only cursors get the longer bound. Strings and config objects, which are every actor, event, search, and contact-store query, keep `PG_QUERY_TIMEOUT_MS` = 4 s, so I-0046 still holds on the resolve path.

Bound: `PG_STREAM_TIMEOUT_MS = 25_000`. That is under portcullis's 30 s default upstream timeout (`portcullis/crates/authstar-config/src/bundle.rs`, `default_upstream_timeout`). So a cursor on a dead connection fails in tower before the caller gives up, which is I-0046's principle applied to streams. The bound covers the whole cursor, from submission to the last row, not each `FETCH`, because pg-cursor never calls the callback that clears pg's timer.

Why streams can take a longer bound: consequent's actor fetch reads with plain queries (`getEventsFor`), not cursors. The only cursor reader in tower is `getEventStream` in `tower/src/lib/activity-feed.ts`, which is not on the identity-resolution path.

Options weighed and rejected:

| Option | Why not |
|--------|---------|
| A second pool with no `query_timeout` for streams | consequent-postgres 2.1.0 takes one pool. Its streams call `pool.connect()` on the same pool as its actor and search stores, and a facade cannot tell them apart at `connect()`. Giving consequent the untimed pool outright drops I-0046's bound from actor reads. An unbounded cursor on a dead connection also hangs until TCP keepalive gives up, which takes minutes. |
| A per-query timeout in consequent-postgres | It would be the cleanest API, but it needs a release of another repository first. The `Client` option gives the same result within tower today. |
| A server-side `statement_timeout` with keepalive | It bounds each `FETCH` on the server, but a dead connection never answers. So it cannot replace pg's client-side timeout, which is what I-0046 needs. |
| Setting `query_timeout` on `Cursor.prototype` | It works, but it mutates a shared module for the whole process. The `Client` option keeps the change inside `createPgPool`. |

Cost: a finished cursor's timer still fires 25 s later. pg-cursor ignores it once the cursor is done. It does not hold up shutdown, because tower ends with `process.exit`.

No ADR: this is a tower-internal pool setting. It will go in `design/tech/tech-stack.md`'s tower paragraph, the one that names I-0064.

Answer with one of:

1. Yes: build it as proposed (recommended).
2. Yes, with a different bound (say which).
3. Make the upstream consequent-postgres change instead.

### 2026-12-05T20:07:37Z bytepunx
1

### 2026-12-05T20:15:27Z agent-S-0074
Resolved: The operator answered 1. Built as proposed in T-0333 (95e412f2), recorded in design/tech/tech-stack.md.
