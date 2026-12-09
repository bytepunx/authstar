---
id: I-0093
title: The golden path fails on Postgres read timeouts in tower and keep while several story namespaces deploy and run checks at once
class: impression
status: closed
count: 7
cost: 24m
first_reported: 2026-12-08T23:37:38Z
last_reported: 2026-12-09T09:44:41Z
updated: 2026-12-09T15:43:22Z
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

### 2026-12-09T00:33:45Z
Story: S-0100.
S-0100's review checks at a9785a3 (log .flai-cache/checks/S-0100-20261209T003059Z.log) ended 32 passed, 3 failed. keep's first request, the step 4 Stripe webhook, answered 500 "Query read timeout" from pg in isProcessed (dist/routes/webhooks.js:505), and steps 4b and 4c then answered "request denied". After keep's signet-coordinated restart at 17:32, every keep step passed, the webhook too. S-0100 changes only spec files and TESTING.md, which no deployed image carries.

### 2026-12-09T01:05:44Z
Story: S-0099.
S-0099's fresh namespace s-0099 at bb79ca7, first golden-path run: step 4's keep billing webhook answered 500, "Failed to get instance 'acme:evt_scenario' of 'stripeEvent' from store with Error: Connection terminated due to connection timeout". Every other check passed (34/35), including keep's signet-coordinated restart. S-0099 changes no keep database code; S-0100 and S-0106 namespaces were deploying and checking at the same time.

### 2026-12-09T01:28:35Z
Story: S-0106.
S-0106's checks at eec0509 (2026-12-09T01:24Z, log .flai-cache/checks/S-0106-20261209T012407Z.log) failed golden-path login step 6. No other authstar namespace was deploying or checking then, but the host was running long close-outs of other projects. Tower, restarted at 01:24:28, took POST /identities/resolve at 01:24:35 and answered 500 at 01:24:39: consequent's account fetch failed with pg's "timeout exceeded when trying to connect" (tower's 2 s connect bound). Portcullis's widened 15 s budget did not come into play. The golden path's new Postgres snapshot (kubectl exec + psql) then got no answer for its whole 30 s bound (01:24:42-01:25:12). Step 3's psql answered at 01:25:13. Herald's step 5 passed with the 90 s boot deadline. So Postgres took no connection for 30 s or more: a stall no service bound on the branch can ride out.

### 2026-12-09T01:44:50Z
Story: S-0099.
S-0099's review deploy of a fresh s-0099 at f3464f9 (checks log .flai-cache/checks/S-0099-20261209T014217Z.log): 34 passed, 1 failed. Keep's first request after boot, the step-4 Stripe webhook, logged "slow request" at 2 s and then 500 "Query read timeout" at 4.8 s, from pg in isProcessed (routes/webhooks.js); every later keep request, including the same webhook after keep's signet restart, took under 0.5 s. This is the second time in S-0099's fresh namespaces (after bb79ca7) that keep's first Postgres query timed out; the runs at ac34200, 2c1626d and dc4f921 passed that step. S-0100's and S-0106's namespaces were live on the same Postgres.

### 2026-12-09T01:53:01Z
Story: S-0099.
S-0099's fresh namespace at 6bbf80a (checks log .flai-cache/checks/S-0099-20261209T015021Z.log): 8 passed, 7 failed. tower's account verification answered 500 "timeout exceeded when trying to connect" (pg connect) and keep's Stripe webhook 500 "Connection terminated due to connection timeout"; the login failed at portcullis's callback and every later failure lacked its session cookie. Both tower and keep could not even connect to the shared Postgres; S-0100's and S-0106's namespaces were live on it.

### 2026-12-09T09:44:41Z
Story: S-0113.
Cause measured (S-0113, T-0460): the shared Postgres runs starved of CPU. kluster's Postgres addon (kluster-lib/addon/postgres.go) installs bitnami/postgresql 18.8.13 (~/.config/kluster/chart-versions.yaml) with no resources, so the chart's default `primary.resourcesPreset: nano` applies: requests 100m CPU and 128Mi, limits 150m CPU and 192Mi. max_connections is the stock 100. A local probe ran postgres:18.7 under those limits with pgbench from an unlimited client for 30 s each (bin/S-0113/pg-probe.sh, not committed):

| Postgres limits | Load | Avg latency | Slowest | Over 2 s |
|---|---|---|---|---|
| none | 90 clients, new connection per read | 289 ms | 650 ms | 0 |
| nano | 90 clients, new connection per read | 7.45 s (connect 636 ms) | 8.9 s | 277 of 384 |
| nano | 30 pooled clients, read-write (one namespace) | 427 ms (first connect 1.0 s) | 2.8 s | 6 |
| nano | 90 pooled clients, read-write (three namespaces) | 2.45 s (first connect 4.6 s) | 17.8 s | 449 of 1120 |
| small (750m, 768Mi) | 90 pooled clients, read-write | 257 ms | 3.5 s (row-lock contention) | 45 |
| small (750m, 768Mi) | 90 clients, new connection per read | 1.23 s (connect 109 ms) | 1.9 s | 0 |

So a 150m CPU limit alone turns load into multi-second connects and reads, past tower's and keep's 2 s connect and 4 s query bounds. Several namespaces deploying at once add load (the first instance), and a CFS-throttled pod with a 100m request gets little CPU when the host is busy with other projects' close-outs (the second instance, no other authstar namespace active). No OOM in the probe: memory stayed under 192Mi. The live pod could not be read: no agent namespace was free (S-0099 and S-0100 hold both), and the checks logs hold no Postgres measurement but S-0106's probe that got no answer.

## Remediation

Story S-0113 remediates this issue, created from it at 2026-12-09T05:19:52Z.
Closed 2026-12-09T15:43:22Z: S-0113. Cause: kluster's shared Postgres runs bitnami's `nano` preset (150m CPU, 192Mi), and under several namespaces' pools its connects and reads take seconds, past tower's and keep's 2 s and 4 s bounds (measured locally, see the S-0113 instance). Fix chosen by the operator (TH-0213, TH-0214): tower, keep, and herald size their pg pool from the bundle config field `dbPoolMax` (10 when unset; specs in each service's spec/behavior/pg-pool.spec.ts), and the kluster sets it to 5 in integration/config/authstar/*.yaml, so a namespace opens at most 15 connections. The golden-path diagnosis now prints the Postgres pod's state, limits, and log (T-0459). The Postgres's size stays kluster's. No live run before review: both agent namespaces were held (S-0099, S-0100), so the review's deploy checks it (D-0072).
