---
id: I-0093
title: The golden path fails on Postgres read timeouts in tower and keep while several story namespaces deploy and run checks at once
class: impression
status: open
count: 1
cost: 30m
first_reported: 2026-12-08T23:37:38Z
last_reported: 2026-12-08T23:37:38Z
updated: 2026-12-08T23:37:38Z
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

## Remediation
