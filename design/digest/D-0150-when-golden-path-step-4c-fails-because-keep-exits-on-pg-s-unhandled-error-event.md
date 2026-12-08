---
id: D-0150
title: "When golden-path step 4c fails because keep exits on pg's unhandled 'error' event after its signet restart, the cause is keep's pg pool without an error listener (I-0079), outside the story: record an instance and redeploy"
kind: cause
sources: [TH-0169, S-0086, I-0079, S-0101, I-0089]
topics: [kluster, integration, keep, testing, postgres, node]
paths: [keep/src/server.ts, integration/scripts/scenario-golden-path.sh, keep/src/lib/pg-pool.ts, keep/src/lib/boot-consequent.ts]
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

One gap remains, outside keep: consequent-postgres 2.1.0 releases a client to the pool without its error after a failed query, so the pool can hand out a connection Postgres already dropped (I-0089). S-0101's narrative records under Decisions: "Recorded I-0089 rather than patching consequent-postgres ... The fix belongs in consequent-postgres; keep's boot retry waits and createPgPool's client listener cover it meanwhile." A failed query on a reused dead connection is an instance of I-0089, not a reopening of I-0079.

Source: TH-0169, S-0086 (`wip/archive/agents/S-0086.md` § Decisions), I-0079, S-0101 (`wip/archive/agents/S-0101.md` § Decisions), I-0089.
