---
id: I-0073
title: Tower hard-codes the _admin application's upstream as web.authstar-platform, so a release in any other namespace gets an admin console that points at no service
class: defect
status: closed
count: 1
cost: 15m
first_reported: 2026-12-03T22:35:55Z
last_reported: 2026-12-03T22:35:55Z
updated: 2026-12-06T00:17:27Z
---

# I-0073 Tower hard-codes the _admin application's upstream as web.authstar-platform, so a release in any other namespace gets an admin console that points at no service

## Description
Tower hard-codes the _admin application's upstream as web.authstar-platform, so a release in any other namespace gets an admin console that points at no service

## Instances

### 2026-12-03T22:35:55Z
Story: S-0073.
Found writing the install guide's registration section (T-0319): tower/src/routes/provisioning.ts:34 sets WEB_UPSTREAM_BASE = `'http://web.authstar-platform.svc.cluster.local:3000'`, used for the reserved `_admin` application at tenant creation (provisioning.ts:187) and by admin-console.ts:95. The chart lets the operator install into any namespace, and the guide asks for the signet namespace to match it, so a release outside authstar-platform gets an `_admin` upstream with no service behind it. docs/operators/install.md tells the operator to install into authstar-platform until this is configurable.

## Remediation

Story S-0078 remediates this issue, created from it at 2026-12-03T23:27:37Z.
Closed 2026-12-06T00:17:27Z: Fixed by S-0078. Tower no longer hard-codes web.authstar-platform: it writes the _admin application's upstream, at tenant creation and from the admin-console route, from its bundle's required provisioning.adminUpstreamBase, and refuses to start without it (ADR-0102). The chart's hook config fills the field, when the values leave it unset, with `http://web.<release namespace>.svc.cluster.local:<web.port>`. Tests that reproduce the issue: tower/spec/behavior/provisioning.spec.ts and admin-console.spec.ts configure web in another namespace and assert the exact upstream (they fail on the old constant); signet-bundle-config.spec.ts covers the missing field; chart/tests/render.test.sh renders into other-ns. The kluster deploy in s-0078 (T-0355) ran tower on the chart's default, `http://web.s-0078.svc.cluster.local:3000`, and its checks passed. The install guide no longer asks for authstar-platform.
