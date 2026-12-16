---
id: I-0006
title: "Harness herald.yaml and keep.yaml point towerBaseUrl at http:// while tower serves only https"
class: defect
status: closed
count: 1
cost: 15m
first_reported: 2026-11-06T18:09:52Z
last_reported: 2026-11-06T18:09:52Z
updated: 2026-11-28T04:23:05Z
---

# I-0006 Harness herald.yaml and keep.yaml point towerBaseUrl at http:// while tower serves only https

## Description
Harness herald.yaml and keep.yaml point towerBaseUrl at http:// while tower serves only https

## Instances

### 2026-11-06T18:09:52Z
Story: S-0009.
S-0009 copied herald's harness towerBaseUrl (`http://tower.authstar.svc.cluster.local:8080`) into chronicle.yaml, then found tower always runs an https listener (tower/src/lib/build-app.ts `https` option, integration/config/authstar/portcullis.yaml towerUpstream comment). Chronicle was corrected to https with NODE_TLS_REJECT_UNAUTHORIZED=0; integration/config/authstar/herald.yaml and keep.yaml still say http://, so herald's per-tenant JWKS resolution and keep's role-reference backfill cannot reach tower in the harness.

## Remediation

Story S-0037 remediates this issue, created from it at 2026-11-15T07:27:57Z.
Closed 2026-11-28T04:23:05Z: S-0037 fixed it. Every in-cluster tower URL in the harness is now https://: herald.yaml's towerBaseUrl, web.yaml's towerBaseUrl, steward.yaml's towerUrl, and the TOWER_BASE_URL and TOWER_URL env values in manifests/16-web.yaml and 15-steward.yaml. keep.yaml had said https since S-0006. Each service verifies tower's SVID through tower-tls.ts (ADR-0113). scripts/check-harness-tower-urls.sh fails on any http:// tower URL under integration/config/authstar/ and integration/manifests/, naming the file and line. It names all five on main's files. scripts/kluster-deploy.sh runs it before it deploys, and the scripts tier tests it with check-harness-tower-urls.test.sh. Verified on kluster namespace s-0037 at 43f0372: the deploy's preflight and the golden path passed, no herald, web, or steward log line names a tower or TLS error, and from herald's pod GET /tenants/acme over https answered 200, while the same call over http failed with UND_ERR_SOCKET.
