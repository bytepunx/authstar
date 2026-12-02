---
id: I-0046
title: Tower crashes on an unhandled pg 'error' event when the shared Postgres drops its connection, so a golden-path login gets 500
class: defect
status: closed
count: 3
cost: 25m
first_reported: 2026-11-18T13:28:57Z
last_reported: 2026-11-28T06:15:30Z
updated: 2026-12-02T17:19:03Z
---

# I-0046 Tower crashes on an unhandled pg 'error' event when the shared Postgres drops its connection, so a golden-path login gets 500

## Description
Tower crashes on an unhandled pg 'error' event when the shared Postgres drops its connection, so a golden-path login gets 500

## Instances

### 2026-11-18T13:28:57Z
Story: S-0031.
flai serve's checks of S-0031 at 7cd8c52 (13:14:44Z) failed at golden-path step 2: "FAIL: login step 6 (portcullis callback, HTTP/1.1 500)". S-0031 changes no service. In s-0031, tower's signet-coordinated restart after tenant provisioning ran cleanly (13:15:14 to 13:15:22). Its first POST /identities/resolve from portcullis then arrived at 13:16:08 and was never answered; portcullis logged "identity resolution failed: error sending request" at 13:16:13. At 13:17:37 tower died with "Error: Connection terminated unexpectedly" from pg/lib/client.js, "Unhandled 'error' event", exit 1, and Kubernetes restarted it. No bundle change came between: the second restart was this crash. The flai-agent account cannot read the shared Postgres pod, so why the server dropped the connection is unknown; other namespaces' database work (S-0028's live teardown, S-0027/S-0028 deploys) ran around then. A redeploy at the same head passed the golden path 11/0 at 13:28:44Z. Two defects: tower's first query hangs about 90 s on a dead connection, and tower exits on a pg Client 'error' event instead of handling it (logging.md: a recoverable error should not exit).

### 2026-11-28T04:42:34Z
Story: S-0048.
flai serve's checks of S-0048 at ae2d68d (04:37:31Z) failed at golden-path step 2: "FAIL: login step 6 (portcullis callback, HTTP/1.1 500)". S-0048 changes no service: it deletes unread SOPS files and rewords comments. Tower's signet-coordinated restart after provisioning ran cleanly (04:38:11 to 04:38:20). Portcullis's POST /identities/resolve then got no answer, and portcullis logged "identity resolution failed: error sending request" at 04:39:12. Tower answered that request 500 only at 04:40:29, about 77 s late: "Failed to get instance ... of 'account' from store with Error: connect ECONNREFUSED 10.43.181.152:5432". So the shared Postgres refused the connection outright this time. Tower did not crash: its later restarts were signet bundle changes. Steps 3, 4, 4b, 4c and the chronicle report failed after it, for want of the account and the session cookie. This instance adds that tower's first query also hangs about 77 s when Postgres refuses, not only when it drops the connection.

### 2026-11-28T06:15:30Z
Story: S-0048.
S-0048's checks on a freshly torn-down and redeployed s-0048 (job S-0048-deploy-20261128T055207Z, at 59ce920, checks from 06:11:27Z) failed at golden-path step 2 again: "FAIL: login step 6 (portcullis callback, HTTP/1.1 500)". Tower logged POST /identities/resolve from portcullis at 06:12:48Z and never answered it. Portcullis logged "identity resolution failed: error sending request" at 06:12:53Z. Tower's GET /operator/tenants/acme/accounts at 06:12:53Z took 13.3 s. Then tower died with "Error: Connection terminated unexpectedly" at pg/lib/client.js:199, "Unhandled 'error' event", the crash of this issue's first instance, and Kubernetes restarted it. This is the second failure in S-0048's namespace within 90 minutes; the first, at 04:39Z, was ECONNREFUSED on 10.43.181.152:5432. S-0043's checks failed on the same morning (TH-0111). The shared Postgres dropped connections repeatedly, and tower both hangs on a dead connection and exits on the pg Client 'error' event.

## Remediation

Story S-0049 remediates this issue, created from it at 2026-11-27T23:29:07Z.
Closed 2026-12-02T17:19:03Z: Fixed by S-0049. createPgPool (tower/src/lib/pg-pool.ts) gives tower's one pg pool an 'error' listener on the pool and on each client, keepAlive, and connect and query timeouts under portcullis's 5 s resolve timeout. consequent-postgres 2.1.0 takes that pool through initialize({ pool }), so no pool in tower is left without a listener. tower/spec/integration/pg-connection-loss.integration.spec.ts reproduces the drop with pg_terminate_backend; against a plain pg.Pool it raised the uncaught error.
