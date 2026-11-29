---
id: I-0025
title: Signet refuses GetServiceConfig on the workload listener, which tower's signetAdmin.getConfig dials
class: defect
status: closed
count: 1
cost: 30m
first_reported: 2026-11-13T22:23:24Z
last_reported: 2026-11-13T22:23:24Z
updated: 2026-11-29T07:44:38Z
---

# I-0025 Signet refuses GetServiceConfig on the workload listener, which tower's signetAdmin.getConfig dials

## Description
Signet refuses GetServiceConfig on the workload listener, which tower's signetAdmin.getConfig dials

## Instances

### 2026-11-13T22:23:24Z
Story: S-0017.
Live on S-0017's kluster namespace s-0017 (deploy at c4b9e1e), tower's `signetAdmin.getConfig('portcullis')` failed with `7 PERMISSION_DENIED: /admin.v1.GitOpsService/GetServiceConfig is only reachable via the admin listener, not the workload listener`. Tower dials signet over the workload listener (`tower/src/lib/signet-admin.ts`, ADR 0103), whose comment expects GetServiceConfig to work there. PatchServiceConfig on the same listener is not refused. S-0017 stopped tenant registration from reading the config. `tower/src/routes/rotate-keys.ts` still calls getConfig to prune key generations past retention, so a live key rotation with pruning likely fails the same way. That is not verified live. Fix either signet's listener policy or tower's rotate-keys.

## Remediation

Story S-0029 remediates this issue, created from it at 2026-11-14T09:30:30Z.
Closed 2026-11-29T07:44:38Z: Tower no longer calls GetServiceConfig: S-0029 removed getConfig from its signet client, and rotate-keys prunes key generations from the record its tenant actor keeps, judged by the next generation's effectiveFrom, with test-guarded removals (ADR-0116). rotate-keys.spec.ts reproduces I-0025 with a fake that offers no read. Golden-path step 6b rotated acme's identity-hash key on a real signet on s-0029 at b0699ca9: 200, and tower's log held no prune failure and no GetServiceConfig.
