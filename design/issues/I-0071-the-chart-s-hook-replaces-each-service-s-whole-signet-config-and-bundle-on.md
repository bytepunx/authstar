---
id: I-0071
title: The chart's hook replaces each service's whole signet config and bundle on every helm upgrade, so it may erase the tenants and keys tower wrote into portcullis's
class: impression
status: closed
count: 1
cost: 15m
first_reported: 2026-12-03T22:31:04Z
last_reported: 2026-12-03T22:31:04Z
updated: 2026-12-05T23:46:47Z
---

# I-0071 The chart's hook replaces each service's whole signet config and bundle on every helm upgrade, so it may erase the tenants and keys tower wrote into portcullis's

## Description
The chart's hook replaces each service's whole signet config and bundle on every helm upgrade, so it may erase the tenants and keys tower wrote into portcullis's

## Instances

### 2026-12-03T22:31:04Z
Story: S-0073.
Read from code while writing the guide's Upgrade section (T-0318), not seen on a cluster: chart/hook/src/provision.ts calls PutServiceConfig with the chart's config for each service, and SyncBundle with the chart's secrets (counting secretsDeleted), while tower patches each tenant into portcullis's config with PatchServiceConfig and writes per-tenant keys into portcullis's bundle (tower/src/lib/signet-admin.ts, ADR-0067 step 5). A helm upgrade after a tenant exists would then remove what tower wrote. docs/operators/install.md warns of it under Upgrade.

## Remediation

Story S-0077 remediates this issue, created from it at 2026-12-03T23:27:37Z.
Closed 2026-12-05T23:46:47Z: Fixed by S-0077. The config half: the hook now reads each service's config, merges the values into it by ADR-0120's rule (a key only signet holds is kept, each tenant's key generations stay as signet holds them, no key is deleted), and puts at the version read, retrying a version conflict up to 5 times (chart/hook/src/merge.ts, provision.ts). A unit test in chart/hook/src/provision.test.ts shows an upgrade with tenants: {} keeping a tenant, its _admin application, and its key generations tower wrote; it fails against the old provision.ts. The bundle half never occurred: SyncBundle adds or updates and deletes no secret, so tower's keys in portcullis's bundle stay (ADR-0120 records the evidence).
