---
id: I-0089
title: consequent-postgres releases a client to the pool without its error after a failed query, so the pool can hand out a connection Postgres already dropped
class: defect
status: closed
count: 1
cost: 10m
first_reported: 2026-12-08T00:22:00Z
last_reported: 2026-12-08T00:22:00Z
updated: 2026-12-17T08:34:19Z
---

# I-0089 consequent-postgres releases a client to the pool without its error after a failed query, so the pool can hand out a connection Postgres already dropped

## Description
consequent-postgres releases a client to the pool without its error after a failed query, so the pool can hand out a connection Postgres already dropped

## Instances

### 2026-12-08T00:22:00Z
Story: S-0101.
Found while T-0435 of S-0101 wrote keep/spec/integration/boot-warm-pg-loss.integration.spec.ts. consequent-postgres 2.1.0's onClient (consequent-postgres/dist/index.js) calls client.release() with no error after a query fails. pg-pool then keeps the client, so the next checkout can get the connection pg_terminate_backend just killed, and that attempt fails on another type's store. The spec waits for a SELECT 1 round trip before each retry to step around it. In keep's server, the boot retry's 1 to 8 s waits and createPgPool's client 'error' listener cover it. The fix belongs in consequent-postgres: release(err) after a failed query.

## Remediation

Story S-0111 remediates this issue, created from it at 2026-12-08T06:18:18Z.
Closed 2026-12-17T08:34:19Z: Fixed by S-0111. consequent-postgres 2.1.1, published from S-0111's patch (TH-0268), releases a client with its error when its query fails, from `onClient` and from a failed event-stream read, so pg-pool destroys it rather than pooling the dropped connection. keep, tower, and herald ask for ^2.1.1. The case in `keep/spec/integration/boot-warm-pg-loss.integration.spec.ts` where a query ends its own backend fails on 2.1.0 (`totalCount` 1) and passes on 2.1.1. The spec's `SELECT 1` wait between boot attempts is gone.
