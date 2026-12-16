---
id: I-0084
title: After their signet-coordinated restarts in a fresh namespace, portcullis's call to tower's /identities/resolve fails and herald's boot cannot reach Postgres, failing the golden path's login and herald steps
class: defect
status: closed
count: 2
cost: 25m
first_reported: 2026-12-07T23:15:23Z
last_reported: 2026-12-09T01:13:29Z
updated: 2026-12-09T01:13:29Z
---

# I-0084 After their signet-coordinated restarts in a fresh namespace, portcullis's call to tower's /identities/resolve fails and herald's boot cannot reach Postgres, failing the golden path's login and herald steps

## Description
After their signet-coordinated restarts in a fresh namespace, portcullis's call to tower's /identities/resolve fails and herald's boot cannot reach Postgres, failing the golden path's login and herald steps

## Instances

### 2026-12-07T23:15:23Z
Story: S-0093.
flai serve's review checks of S-0093 in a freshly deployed s-0093 at 87b6d66 (log ~/.flai/serve/checks/S-0093-20261207T231133Z.log). Tower and portcullis restarted and were Ready at 23:11:57Z; the login at 23:12:04Z got 500 from portcullis's callback, whose log says "identity resolution failed error=request to tower failed: error sending request for url (`https://tower.s-0093.svc.cluster.local:8080/identities/resolve`)", so steps 2, 2b, 4b, and 4c failed. After herald's key rotation, herald restarted and crash-looped at boot ("TemplateStoreUnavailableError ... consequent returned no instance ... check that Postgres is reachable", restart-supervisor "server failed -- exiting"), not Ready within 120s. The symptoms are those of closed I-0051 (tower stall on the first resolve after a restart) and closed I-0057 (herald's boot after a restart), so either regressed or the shared Postgres was unreachable then. S-0093 changes no service code (test scripts and docs only).

### 2026-12-09T01:13:29Z
Story: S-0099.
S-0099's fresh namespace s-0099 at dc4f921, first golden-path run: tower restarted (signet-coordinated, Ready again in 19s), then login step 6 got 500 at portcullis's callback; portcullis logged "identity resolution failed error=request to tower failed: error sending request for url (`https://tower.s-0099.svc.cluster.local:8080/identities/resolve`)". 10 passed, 5 failed, every failure downstream of the missing session cookie. The same code passed the golden path on fresh namespaces at ac34200 and 2c1626d.

## Remediation

Story S-0106 remediates this issue, created from it at 2026-12-08T05:30:03Z.
Closed 2026-12-09T01:07:05Z: S-0106. Portcullis gives tower's POST /identities/resolve 15 s instead of 5 s, with no retry (RESOLVE_TIMEOUT, authstar-middleware/src/identities.rs); the integration test a_login_whose_identity_resolution_takes_seven_seconds_still_issues_a_session fails on the old budget. Herald's boot retries until a 90 s deadline in one container instead of 5 attempts over 15 s (herald/src/lib/boot-consequent.ts), and the chart gives herald a 2-minute startup probe as tower has; herald/spec/behavior/boot-consequent.spec.ts reproduces a 60 s store outage and fails on the old retry. The golden path now prints the failing services' log tails and a Postgres snapshot when a restart wait or the login fails (diagnose_failure, integration/scripts/lib.sh), so a further stall is measurable. The shared-Postgres contention behind the stall stays open as I-0093. No kluster namespace was free while S-0106 was in progress, so the golden path's run at its head is the review's deploy and checks.
