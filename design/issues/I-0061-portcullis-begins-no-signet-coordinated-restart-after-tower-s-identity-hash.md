---
id: I-0061
title: Portcullis begins no signet-coordinated restart after tower's identity-hash rotation changes its bundle
class: defect
status: closed
count: 1
cost: 20m
first_reported: 2026-11-29T07:37:21Z
last_reported: 2026-11-29T07:37:21Z
updated: 2026-12-07T22:02:14Z
---

# I-0061 Portcullis begins no signet-coordinated restart after tower's identity-hash rotation changes its bundle

## Description
Portcullis begins no signet-coordinated restart after tower's identity-hash rotation changes its bundle

## Instances

### 2026-11-29T07:37:21Z
Story: S-0029.
Live on S-0029's kluster namespace s-0029 (deploy at d184232c, checks log /home/alex/.flai/serve/checks/S-0029-20261129T073117Z.log), golden-path step 6b's `POST /operator/tenants/acme/rotate-keys` with `{"keys":["identity-hash"]}` answered 200 with identity-hash rotated, and tower logged no error. Tower pushes the new secret to portcullis's bundle (SyncBundle) and appends the generation to portcullis's config (PatchServiceConfig). Portcullis then began no signet-coordinated restart within 120s: the pod portcullis-7964b54f7b-hb5j5 kept 0 restarts minutes later, and its log held no restart-lock line. Step 1's portcullis wait also saw no restart, though there the narrow `_admin` patch may change nothing. Portcullis does restart on the bundle changes kluster-deploy.sh seeds (I-0040). So a rotated key may not reach a running portcullis until something else restarts it. Not investigated: whether the patch reached the bundle portcullis watches, or whether its watch missed the change. S-0029 made step 6b's restart wait non-required so the run goes on.

## Remediation

Story S-0083 remediates this issue, created from it at 2026-12-05T20:09:33Z.
Closed 2026-12-07T22:02:14Z: S-0083: portcullis depends on signet-client 0.7.2, whose acquire_lock sends its first request before awaiting the call (I-0078), so portcullis now takes signet's restart lock. Golden-path step 6b's portcullis wait is required; live on s-0083 at 607e6c0, portcullis began its restart 5s after tower's identity-hash rotation and was Ready again in its container (33 passed, 0 failed).
