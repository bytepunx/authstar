---
id: I-0093
title: The golden path fails on Postgres read timeouts in tower and keep while several story namespaces deploy and run checks at once
class: impression
status: open
count: 2
cost: 25m
first_reported: 2026-12-08T23:37:38Z
last_reported: 2026-12-09T01:28:35Z
updated: 2026-12-09T05:19:52Z
---

# I-0093 The golden path fails on Postgres read timeouts in tower and keep while several story namespaces deploy and run checks at once

## Description
The golden path fails on Postgres read timeouts in tower and keep while several story namespaces deploy and run checks at once

## Instances

### 2026-12-08T23:37:38Z
First recorded on story/S-0092 as I-0088 at 2026-12-08T00:01:45Z; S-0092 was cancelled on 2026-12-08, so the record is filed again on main. S-0092's review deploy of a fresh s-0092 at 9f423811 (checks log ~/.flai/serve/checks/S-0092-20261207T235707Z.log) failed 18 passed, 11 failed.

- tower's account verification answered HTTP 500 "Searching for matches on 'account' failed with Error: Query read timeout" (pg client).
- keep's Stripe webhook hung at "consequent.fetch stripeEvent" past its 20 s deadline.
- Every keep-backed step then answered 500 "request denied".
- tower's role definition answered 500 "Cannot read properties of null (reading 'state')".

Four stories were in progress with namespaces at the time, deploying and running checks against the cluster's one shared Postgres. Golden-path runs that hour failed with varied counts: S-0093 5 and 1, S-0097 4 and 5, S-0092 3 and 11. S-0097 passed at 23:51Z, and S-0092 passed at 23:06Z. The story agent's ServiceAccount cannot list pods at cluster scope, so the shared Postgres's load could not be read from here. This is unmeasured; possibly related to I-0079. S-0092 changes no service code.

### 2026-12-09T01:28:35Z
Story: S-0106.
S-0106's checks at eec0509 (2026-12-09T01:24Z, log .flai-cache/checks/S-0106-20261209T012407Z.log) failed golden-path login step 6. No other authstar namespace was deploying or checking then, but the host was running long close-outs of other projects. Tower, restarted at 01:24:28, took POST /identities/resolve at 01:24:35 and answered 500 at 01:24:39: consequent's account fetch failed with pg's "timeout exceeded when trying to connect" (tower's 2 s connect bound). Portcullis's widened 15 s budget did not come into play. The golden path's new Postgres snapshot (kubectl exec + psql) then got no answer for its whole 30 s bound (01:24:42-01:25:12). Step 3's psql answered at 01:25:13. Herald's step 5 passed with the 90 s boot deadline. So Postgres took no connection for 30 s or more: a stall no service bound on the branch can ride out.

## Remediation

Story S-0113 remediates this issue, created from it at 2026-12-09T05:19:52Z.
