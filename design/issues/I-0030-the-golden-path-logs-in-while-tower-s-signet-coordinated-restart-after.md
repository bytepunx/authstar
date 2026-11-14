---
id: I-0030
title: The golden path logs in while tower's signet-coordinated restart after provisioning is under way, so the portcullis callback gets a 500
class: defect
status: open
count: 1
cost: 30m
first_reported: 2026-11-14T11:14:19Z
last_reported: 2026-11-14T11:14:19Z
updated: 2026-11-14T11:14:19Z
---

# I-0030 The golden path logs in while tower's signet-coordinated restart after provisioning is under way, so the portcullis callback gets a 500

## Description
The golden path logs in while tower's signet-coordinated restart after provisioning is under way, so the portcullis callback gets a 500

## Instances

### 2026-11-14T11:14:19Z
Story: S-0014.
S-0014's first kluster checks run, at 731afd4 in namespace s-0014, failed at golden-path login step 6. The portcullis callback returned 500 and logged `identity resolution failed ... request to tower failed: error sending request for url (https://tower.s-0014.svc.cluster.local:8080/identities/resolve)` at 11:12:56Z. Tower provisioned acme at 11:12:40, then logged `signet bundle changed -- acquired restart lock, shutting down for Kubernetes to restart` at 11:12:49, and was down when the callback came. `scenario-golden-path.sh` goes straight from step 1 (provisioning) to step 2 (login) without waiting for that restart. Other stories' first runs (S-0006, S-0013, S-0015, S-0016) finished login 2 to 5 seconds after provisioning and won the race. This run's Dex steps took 16 seconds, with three story namespaces running at once. S-0014 does not change tower's restart, portcullis, or the login path. Fix: have step 1 wait for tower's post-provisioning restart, or for tower to be ready again, before logging in.

## Remediation
