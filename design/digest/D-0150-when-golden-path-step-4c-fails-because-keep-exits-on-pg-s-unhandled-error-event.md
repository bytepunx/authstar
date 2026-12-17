---
id: D-0150
title: "When golden-path step 4c fails because keep exits on pg's unhandled 'error' event after its signet restart, the cause is keep's pg pool without an error listener (I-0079), outside the story: record an instance and redeploy"
kind: cause
sources: [TH-0169, S-0086, I-0079, S-0101, I-0089, S-0111]
topics: [kluster, integration, keep, tower, herald, testing, postgres, node, dependencies]
paths: [keep/src/server.ts, integration/scripts/scenario-golden-path.sh, keep/src/lib/pg-pool.ts, keep/src/lib/boot-consequent.ts, keep/package.json, tower/package.json, herald/package.json, keep/spec/integration/boot-warm-pg-loss.integration.spec.ts]
date: 2026-12-07
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0150 When golden-path step 4c fails because keep exits on pg's unhandled 'error' event after its signet restart, the cause is keep's pg pool without an error listener (I-0079), outside the story: record an instance and redeploy

flai serve's checks of S-0086 at 53a9892 failed three steps, all in golden-path step 4c (TH-0169). The plan mapping through web's form got HTTP 500 `{"error":"request denied"}` for 90 s.

agent-S-0086 read keep's log in `s-0086` and recorded I-0079:

- Keep restarted in its container for the Stripe-key push at 00:55:03.
- Its first request afterwards, `GET /tenants/acme/plan-mappings`, logged slow at 2002 ms and never completed.
- At 00:57:20 pg raised "Connection terminated unexpectedly" as an unhandled `error` event, keep exited 1, and its container restarted.

The cause is in keep, not in the story. Tower (S-0049, I-0046) and herald (S-0081, I-0057) give their pg pool an error listener on the pool and on each client, keepAlive, and connect and query timeouts through `createPgPool`. I-0079: "Keep still hands consequent-postgres no such pool (keep/src/server.ts), so it is left with neither." Its recommended fix is to port tower's `createPgPool` to keep, with a pg-connection-loss integration spec, as its own story.

S-0086 changed nothing deployed. Its narrative records under Decisions: "The branch's code is unchanged for it, as the send-back prompt asks; only the issue is recorded." It moved back to review at de9e452, and the review's redeploy passed its checks there.

So while I-0079 is open, when keep's `kubectl logs --previous` in a story namespace ends with that pg error after a signet restart, record an instance of I-0079 and ask for the deploy and checks again. D-0073 covers the same pattern in tower before S-0049.

S-0101 (accepted 2026-12-08) fixed I-0079 and closed it. I-0079's fix: "Keep's server and one-shot jobs hand consequent-postgres one pool from keep/src/lib/pg-pool.ts's createPgPool, with consequent-postgres ^2.1.0. The pool logs a dropped connection at warn and times out a dead one in seconds. keep/src/lib/boot-consequent.ts creates every actor type's stores before the port opens, retrying with a fresh consequent, so a store whose DDL fails is never cached." S-0101's checks in a fresh namespace at 585c589 passed 35/0, and step 4c's plan mapping took on its first try. So on a branch based on main after S-0101, keep exiting on that pg error, or step 4c's plan mapping failing 500 after keep's restart, means the branch predates S-0101, or a new pool or actor type in keep bypasses `createPgPool` or `bootConsequent` (D-0090).

S-0101 left one gap, outside keep: consequent-postgres 2.1.0 released a client to the pool without its error after a failed query, so the pool could hand out a connection Postgres had already dropped (I-0089). S-0111 (accepted 2026-12-17) closed it upstream. I-0089's fix: "consequent-postgres 2.1.1, published from S-0111's patch (TH-0268), releases a client with its error when its query fails, from `onClient` and from a failed event-stream read, so pg-pool destroys it rather than pooling the dropped connection. keep, tower, and herald ask for ^2.1.1." S-0111's narrative adds that the event-stream read "is the same defect as onClient's, so 2.1.1 fixes both."

S-0111 also removed the `SELECT 1` wait between boot attempts in `keep/spec/integration/boot-warm-pg-loss.integration.spec.ts`, and added a deterministic reproducer there. Its narrative's Decisions: "a query that ends its own backend through consequent-postgres's client must leave pool.totalCount at 0." That case fails on 2.1.0 (`totalCount` 1) and passes on 2.1.1. The planner's tightened give-up case stays too, but "on 2.1.0 it failed only 1 run in 3, because it depends on a race." So a pg connection-loss defect is proven by a query that ends its own backend, not by a race.

So on a branch based on main after S-0111, a failed query followed by a reused dead connection means a service resolves consequent-postgres below 2.1.1, or a pool's client is released without its error outside consequent-postgres.

Source: TH-0169, S-0086 (`wip/archive/agents/S-0086.md` § Decisions), I-0079, S-0101 (`wip/archive/agents/S-0101.md` § Decisions), I-0089, S-0111 (`wip/archive/agents/S-0111.md` § Decisions), TH-0268.
