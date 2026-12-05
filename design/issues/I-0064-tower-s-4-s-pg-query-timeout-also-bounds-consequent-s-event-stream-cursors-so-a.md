---
id: I-0064
title: Tower's 4 s pg query timeout also bounds consequent's event-stream cursors, so a stream read longer than 4 s fails
class: impression
status: closed
count: 1
first_reported: 2026-12-02T17:18:45Z
last_reported: 2026-12-02T17:18:45Z
updated: 2026-12-05T20:15:12Z
---

# I-0064 Tower's 4 s pg query timeout also bounds consequent's event-stream cursors, so a stream read longer than 4 s fails

## Description
Tower's 4 s pg query timeout also bounds consequent's event-stream cursors, so a stream read longer than 4 s fails

## Instances

### 2026-12-02T17:18:45Z
Story: S-0049.
S-0049 gives consequent-postgres 2.1.0 tower's createPgPool pool, whose query_timeout is 4000 ms (below portcullis's 5 s resolve timeout). pg 8.22 starts that timer when it submits a query and clears it only through the query's callback. pg-cursor never calls that callback, so the timer fires 4 s after every cursor is submitted. A cursor already done ignores it. A cursor still being read is failed with 'Query read timeout': consequent-postgres's getEventStreamFor reads one row per round trip, so getEventStream over many events (the activity feed, tower/src/lib/activity-feed.ts) would fail past 4 s where it used to finish. pg-cursor emits no 'error' without a listener, so it cannot crash tower. Not measured: no tenant's stream is known to take 4 s. If it does, options are a second pool without query_timeout for streams, or a per-query timeout in consequent-postgres.

## Remediation

Story S-0074 remediates this issue, created from it at 2026-12-02T17:45:50Z.
Closed 2026-12-05T20:15:12Z: S-0074 fixed it. tower's createPgPool passes pg.Pool a StreamBoundClient (tower/src/lib/pg-pool.ts), which gives a pg-cursor with no query_timeout of its own PG_STREAM_TIMEOUT_MS = 25 s. That is under portcullis's 30 s upstream timeout. Plain queries keep the 4 s bound I-0046 needs. Before the fix, the stream ended early with no error rather than failing: pg's timer moved the cursor to done, and getEventStreamFor reported the stream finished. tower/spec/integration/event-stream-timeout.integration.spec.ts reproduces this against a real Postgres. It reads a stream paused past the query timeout, and it checks that a plain query still fails within 4 s.
