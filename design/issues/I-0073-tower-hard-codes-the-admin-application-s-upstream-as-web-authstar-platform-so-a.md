---
id: I-0073
title: Tower hard-codes the _admin application's upstream as web.authstar-platform, so a release in any other namespace gets an admin console that points at no service
class: defect
status: open
count: 1
cost: 15m
first_reported: 2026-12-03T22:35:55Z
last_reported: 2026-12-03T22:35:55Z
updated: 2026-12-03T23:27:37Z
---

# I-0073 Tower hard-codes the _admin application's upstream as web.authstar-platform, so a release in any other namespace gets an admin console that points at no service

## Description
Tower hard-codes the _admin application's upstream as web.authstar-platform, so a release in any other namespace gets an admin console that points at no service

## Instances

### 2026-12-03T22:35:55Z
Story: S-0073.
Found writing the install guide's registration section (T-0319): tower/src/routes/provisioning.ts:34 sets WEB_UPSTREAM_BASE = 'http://web.authstar-platform.svc.cluster.local:3000', used for the reserved _admin application at tenant creation (provisioning.ts:187) and by admin-console.ts:95. The chart lets the operator install into any namespace, and the guide asks for the signet namespace to match it, so a release outside authstar-platform gets an _admin upstream with no service behind it. docs/operators/install.md tells the operator to install into authstar-platform until this is configurable.

## Remediation

Story S-0078 remediates this issue, created from it at 2026-12-03T23:27:37Z.
