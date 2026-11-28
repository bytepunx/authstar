---
id: I-0050
title: Keep's stripe-config set() pushes the secret key and the webhook secret as two separate signet syncs, so one PATCH can change keep's bundle twice
class: defect
status: closed
count: 1
cost: 10m
first_reported: 2026-11-28T04:24:11Z
last_reported: 2026-11-28T04:24:11Z
updated: 2026-11-28T22:55:51Z
---

# I-0050 Keep's stripe-config set() pushes the secret key and the webhook secret as two separate signet syncs, so one PATCH can change keep's bundle twice

## Description
Keep's stripe-config set() pushes the secret key and the webhook secret as two separate signet syncs, so one PATCH can change keep's bundle twice

## Instances

### 2026-11-28T04:24:11Z
Found reviewing S-0052. keep/src/lib/signet-stripe-config-store.ts set() awaits pushSecret for the secret key, then for the webhook secret. Each is its own SyncBundle, so keep's bundle changes twice for one request. If keep's restart-on-bundle-change sees the first change before the second push lands, the request is cut with only the secret key stored; otherwise the second change can start a second restart minutes after the first, which Kubernetes backs off (I-0041). S-0052 puts this path on the golden path, where step 4c waits for one restart only. Recommended: push both secrets in one archive in one SyncBundle.

## Remediation

Story S-0063 remediates this issue, created from it at 2026-11-28T22:01:16Z.
Closed 2026-11-28T22:55:51Z: S-0063 (T-0267, 159c3f8): keep's stripe-config set() now sends the secret key and the webhook secret as two entries of one archive in one SyncBundle, so one PATCH changes keep's bundle once. keep/spec/behavior/signet-stripe-config-store.spec.ts pins one syncBundle call holding both paths for set(), and its case fails against the old store. Golden-path step 4c against a real signetd was left to S-0063's review deploy: no kluster namespace was free while it was in progress.
