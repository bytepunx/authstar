---
id: I-0079
title: Keep crashes on an unhandled pg 'error' event, and its first request after a signet restart hangs on Postgres, so golden-path step 4c's plan mapping gets 500
class: defect
status: closed
count: 3
cost: 22m
first_reported: 2026-12-07T01:00:11Z
last_reported: 2026-12-08T00:08:29Z
updated: 2026-12-08T05:39:11Z
---

# I-0079 Keep crashes on an unhandled pg 'error' event, and its first request after a signet restart hangs on Postgres, so golden-path step 4c's plan mapping gets 500

## Description
Keep crashes on an unhandled pg 'error' event, and its first request after a signet restart hangs on Postgres, so golden-path step 4c's plan mapping gets 500

## Instances

### 2026-12-07T01:00:11Z
Story: S-0086.
S-0086's kluster checks at 53a9892 (log ~/.flai/serve/checks/S-0086-20261207T005339Z.log) failed 25 passed, 3 failed, all in step 4c. The plan mapping through web's form got HTTP 500 {"error":"request denied"} for 90 s, so the upgrade page and the checkout failed after it. Keep's log in s-0086 shows the following. Keep restarted in its container for the Stripe-key push at 00:55:03 (restart-lock release timed out after 2000 ms). Its first request afterwards, GET /tenants/acme/plan-mappings at 00:55:07, logged slow at 2002 ms and never completed. At 00:57:20 pg raised "Connection terminated unexpectedly" as an unhandled 'error' event, the server exited 1, and the supervisor exited ("server failed -- exiting"), so the container restarted. Web's fetch to keep failed with "other side closed" at the same moment. Tower (S-0049, I-0046) and herald (S-0081, I-0057) give their pg pool an error listener on the pool and on each client, keepAlive, and connect and query timeouts through createPgPool. Keep still hands consequent-postgres no such pool (keep/src/server.ts), so it is left with neither. S-0086 changes only keep/spec/behavior/slow-request-log.spec.ts and I-0066, neither of which is deployed. Recommendation: port tower's createPgPool to keep, with a pg-connection-loss integration spec, as S-0049 did.

### 2026-12-07T23:15:18Z
Story: S-0093.
flai serve's review checks of S-0093 in s-0093 at 87b6d66 (log ~/.flai/serve/checks/S-0093-20261207T231133Z.log) failed golden-path step 4: keep answered 500 {"error":"stripe webhook passed its deadline"}, and keep's log names the pending step "consequent.fetch stripeEvent" with deadline_ms 20000, the first request after its signet-coordinated restart hanging on Postgres. S-0093 changes no service code (test scripts and docs only), so S-0093 was sent back from review for this alone (TH-0183).

### 2026-12-08T00:08:29Z
Story: S-0101.
S-0101's kluster checks at 6c66f33 (createPgPool wired in, 2026-12-08T00:07Z): keep no longer exits (0 restarts), but golden-path step 4c still failed 3 checks. After keep's signet restart its first GET /tenants/acme/plan-mappings logged slow at 2002 ms, then failed at about 4 s with "Failed to initialize search adapter for type 'planMapping' ... Creating set search field function for planMapping failed with Query read timeout": the new 4 s query bound fired on the search store's DDL. consequent caches the failed adapter, so every later POST /tenants/acme/plan-mappings failed 500 with "Cannot read properties of null (reading 'actor')" for the 90 s the check retried. The pool fix turns the hang into a fast failure, but keep also needs tower's warm-up before the port opens (I-0051) and herald's retry with a fresh consequent (I-0057).

## Remediation

Story S-0101 remediates this issue, created from it at 2026-12-07T04:40:05Z.
Closed 2026-12-08T05:39:11Z: Fixed by S-0101. Keep's server and one-shot jobs hand consequent-postgres one pool from keep/src/lib/pg-pool.ts's createPgPool, with consequent-postgres ^2.1.0. The pool logs a dropped connection at warn and times out a dead one in seconds. keep/src/lib/boot-consequent.ts creates every actor type's stores before the port opens, retrying with a fresh consequent, so a store whose DDL fails is never cached. keep/spec/integration/pg-connection-loss.integration.spec.ts and boot-warm-pg-loss.integration.spec.ts reproduce both failures. S-0101's checks in a fresh namespace at 585c589 passed 35/0: in golden-path step 4c keep restarted in its container, and the plan mapping took on try 1.
