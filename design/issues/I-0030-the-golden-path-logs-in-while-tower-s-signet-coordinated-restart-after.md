---
id: I-0030
title: The golden path logs in while tower's signet-coordinated restart after provisioning is under way, so the portcullis callback gets a 500
class: defect
status: open
count: 2
cost: 28m
first_reported: 2026-11-14T11:14:19Z
last_reported: 2026-11-14T11:19:49Z
updated: 2026-11-14T11:19:49Z
---

# I-0030 The golden path logs in while tower's signet-coordinated restart after provisioning is under way, so the portcullis callback gets a 500

## Description
The golden path logs in while tower's signet-coordinated restart after provisioning is under way, so the portcullis callback gets a 500

## Instances

### 2026-11-14T11:14:19Z
Story: S-0014.
S-0014's first kluster checks run, at 731afd4 in namespace s-0014, failed at golden-path login step 6. The portcullis callback returned 500 and logged `identity resolution failed ... request to tower failed: error sending request for url (https://tower.s-0014.svc.cluster.local:8080/identities/resolve)` at 11:12:56Z. Tower provisioned acme at 11:12:40, then logged `signet bundle changed -- acquired restart lock, shutting down for Kubernetes to restart` at 11:12:49, and was down when the callback came. `scenario-golden-path.sh` goes straight from step 1 (provisioning) to step 2 (login) without waiting for that restart. Other stories' first runs (S-0006, S-0013, S-0015, S-0016) finished login 2 to 5 seconds after provisioning and won the race. This run's Dex steps took 16 seconds, with three story namespaces running at once. S-0014 does not change tower's restart, portcullis, or the login path. Fix: have step 1 wait for tower's post-provisioning restart, or for tower to be ready again, before logging in.

### 2026-11-14T11:19:49Z
Story: S-0014.
S-0014's second checks run, at ff7bb98 in s-0014 after an in-place redeploy, passed login. It failed herald send-and-verify (`payload decryption failed: oaep decoding error`) and chronicle's auth-funnel report through portcullis (401 `missing or invalid internal token`).

Cause for herald:
- The first run stopped at login, so herald's key rotation never ran then.
- In the second run, tower booted with the ephemeral herald key and encrypted the invite with it.
- The rotation at 11:18:02 changed signet's bundle, and tower took its restart lock at 11:18:12, after the invite was already encrypted.
- Other stories' first runs reached the rotation, so their later runs found the key in signet.

Chronicle:
- The 401 came 12 seconds after that tower restart.
- Provisioning answered 201 again, so the redeploy gave a fresh database while signet kept run 1's state.

The run took about 70 seconds; passing runs take about 10, so the restarts it triggers land mid-run. Same class as the first instance: the golden path does not wait for the signet-coordinated restarts it sets off. No service but tower reads `seatLimit`, and S-0014 changes none of these paths.

## Remediation
