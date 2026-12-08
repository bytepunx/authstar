---
id: I-0084
title: After their signet-coordinated restarts in a fresh namespace, portcullis's call to tower's /identities/resolve fails and herald's boot cannot reach Postgres, failing the golden path's login and herald steps
class: defect
status: open
count: 1
cost: 30m
first_reported: 2026-12-07T23:15:23Z
last_reported: 2026-12-07T23:15:23Z
updated: 2026-12-08T05:30:03Z
---

# I-0084 After their signet-coordinated restarts in a fresh namespace, portcullis's call to tower's /identities/resolve fails and herald's boot cannot reach Postgres, failing the golden path's login and herald steps

## Description
After their signet-coordinated restarts in a fresh namespace, portcullis's call to tower's /identities/resolve fails and herald's boot cannot reach Postgres, failing the golden path's login and herald steps

## Instances

### 2026-12-07T23:15:23Z
Story: S-0093.
flai serve's review checks of S-0093 in a freshly deployed s-0093 at 87b6d66 (log ~/.flai/serve/checks/S-0093-20261207T231133Z.log). Tower and portcullis restarted and were Ready at 23:11:57Z; the login at 23:12:04Z got 500 from portcullis's callback, whose log says "identity resolution failed error=request to tower failed: error sending request for url (https://tower.s-0093.svc.cluster.local:8080/identities/resolve)", so steps 2, 2b, 4b, and 4c failed. After herald's key rotation, herald restarted and crash-looped at boot ("TemplateStoreUnavailableError ... consequent returned no instance ... check that Postgres is reachable", restart-supervisor "server failed -- exiting"), not Ready within 120s. The symptoms are those of closed I-0051 (tower stall on the first resolve after a restart) and closed I-0057 (herald's boot after a restart), so either regressed or the shared Postgres was unreachable then. S-0093 changes no service code (test scripts and docs only).

## Remediation

Story S-0106 remediates this issue, created from it at 2026-12-08T05:30:03Z.
