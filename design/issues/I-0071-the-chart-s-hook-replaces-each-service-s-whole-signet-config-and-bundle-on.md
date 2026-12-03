---
id: I-0071
title: The chart's hook replaces each service's whole signet config and bundle on every helm upgrade, so it may erase the tenants and keys tower wrote into portcullis's
class: impression
status: open
count: 1
cost: 15m
first_reported: 2026-12-03T22:31:04Z
last_reported: 2026-12-03T22:31:04Z
updated: 2026-12-03T23:27:37Z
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
