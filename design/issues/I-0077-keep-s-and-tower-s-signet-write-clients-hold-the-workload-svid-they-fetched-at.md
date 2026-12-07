---
id: I-0077
title: "Keep's and tower's signet write clients hold the workload SVID they fetched at startup, so after it expires every Stripe-config push or tenant-secret push fails with \"bad certificate\""
class: defect
status: closed
count: 2
cost: 35m
first_reported: 2026-12-05T19:18:45Z
last_reported: 2026-12-05T19:30:15Z
updated: 2026-12-07T04:47:59Z
---

# I-0077 Keep's and tower's signet write clients hold the workload SVID they fetched at startup, so after it expires every Stripe-config push or tenant-secret push fails with "bad certificate"

## Description
Keep's and tower's signet write clients hold the workload SVID they fetched at startup, so after it expires every Stripe-config push or tenant-secret push fails with "bad certificate"

## Instances

### 2026-12-05T19:18:45Z
Story: S-0071.
S-0071, 2026-12-04: in authstar, keep's pod had run about 3.6 hours when the golden path set the tenant's Stripe key through web. Keep answered 500: "14 UNAVAILABLE: No connection established ... ssl/tls alert bad certificate ... SSL alert number 42" from its SyncBundle to signet (bin/S-0071/authstar-keep.log). keep/src/lib/signet-stripe-config-store.ts:152 calls dialWorkloadGitOps once at startup. @bytepunx/signet-client 0.9.0 fetches one X.509 SVID per dial with "no background rotation", so once that SVID expires every new connection's client certificate is refused. tower/src/lib/signet-admin.ts:122 dials the same way for its tenant-secret pushes to portcullis and tower. In s-0071 the step passes because every deploy restarts keep, so the golden path never meets an old pod. The four billing failures of the operator's authstar run (Stripe key, plan mapping, upgrade-page plan, checkout) follow from this one push. Fix: dial per push, or rebuild the channel credentials before the SVID's notAfter.

### 2026-12-05T19:30:15Z
Story: S-0071.
S-0071, 2026-12-05: herald too. The operator rolled keep and tower in authstar and ran the golden path, which got 33 passed and 1 failed. The one failure was herald's key rotation (HTTP 502), on both keys: "14 UNAVAILABLE: No connection established. Last error: Error: unable to verify the first certificate". herald/src/lib/signet-admin.ts:97 calls dialWorkloadGitOps once at startup, and herald's pod had not been restarted. After the redeploy, whose hook writes restarted every service, the golden path passed 33/0 (bin/S-0071/authstar-golden-path-redeploy.log).

## Remediation

Story S-0091 remediates this issue, created from it at 2026-12-05T20:09:36Z.
Closed 2026-12-07T04:47:59Z: Fixed by S-0091: keep's Stripe-config store, tower's signet admin, and herald's signet admin no longer dial dialWorkloadGitOps once at startup. Each signet GitOps write dials its own connection, presenting an SVID fetched at that moment, and closes it when the write ends, so no write outlives its certificate. Each service's spec/behavior spec reproduces an expired first connection and fails against the startup dial. The bundle-read clients' startup dial is S-0099's.
