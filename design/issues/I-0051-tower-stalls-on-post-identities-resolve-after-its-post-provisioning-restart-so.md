---
id: I-0051
title: Tower stalls on POST /identities/resolve after its post-provisioning restart, so portcullis's callback gives up after 5s and the golden-path login gets 500
class: defect
status: closed
count: 1
cost: 15m
first_reported: 2026-11-28T04:36:05Z
last_reported: 2026-11-28T04:36:05Z
updated: 2026-11-28T06:36:50Z
---

# I-0051 Tower stalls on POST /identities/resolve after its post-provisioning restart, so portcullis's callback gives up after 5s and the golden-path login gets 500

## Description
Tower stalls on POST /identities/resolve after its post-provisioning restart, so portcullis's callback gives up after 5s and the golden-path login gets 500

## Instances

### 2026-11-28T04:36:05Z
Story: S-0046.
flai serve's checks of S-0046 at c3a77f6d failed at golden-path step 2 with "FAIL: login step 6 (portcullis callback, HTTP/1.1 500)" (TH-0103). Steps 4b, 4c, and 6's report read failed after it for want of the session cookie.

What the logs show:

- The golden path waited for tower's post-provisioning restart. Tower was Ready at 21:32:42.
- Tower logged `POST /identities/resolve` as req-1 at 04:33:30.043Z, and no `request completed` follows before the container exited at 04:34:18Z, on herald's key-rotation restart.
- Portcullis logged "identity resolution failed: request to tower failed: error sending request" at 04:33:35.035Z, 5 s after the request.
- Tower's next request, `GET /operator/tenants/acme/accounts`, took 17.3 s.
- Step 3 still found the account, so the resolve finished late.

No pg 'error' event, crash, or bundle change came between them, unlike I-0046. Tower's database calls stalled for about 20 s instead. Other namespaces (S-0032, S-0037, S-0048, S-0052) were deploying and checking against the shared Postgres at the time. Why it stalled is unknown: the flai-agent account cannot read the shared Postgres pod.

S-0046 changes only `scripts/lib-kluster.sh`'s signet port-forward on the host, so the branch is not the cause. S-0046 asked for the deploy and checks again at the same head.

## Remediation

Story S-0053 remediates this issue, created from it at 2026-11-28T04:36:13Z.
Closed 2026-11-28T06:36:50Z: S-0053. The first find('identity') of a tower process created consequent-postgres's identity search adapter, which runs CREATE TABLE/INDEX IF NOT EXISTS and CREATE OR REPLACE FUNCTION, so the first POST /identities/resolve after every restart ran DDL and waited on whatever lock it met. Tower now runs that find before it listens. Its readiness probe calls /_ready, which bounds a read of identity_search and a SELECT 1 at 2 s, so the golden path no longer logs in while tower's queries stall. A request slower than 2 s logs a 'slow request' line with a timed readiness check, so a further stall shows whether Postgres answered. tower/spec/integration/readiness.integration.spec.ts reproduces the stall with a held lock. Three golden-path checks runs on s-0053 at abfe48f passed the login.
