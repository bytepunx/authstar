---
id: T-0201
type: task
nature: remediation
title: "Point herald's harness towerBaseUrl at https://"
status: backlog
parent: S-0037
owner: bytepunx
created: 2026-11-27T23:42:30Z
updated: 2026-11-27T23:42:30Z
transitions: []
stream: S-0037
tags: [integration, herald]
touches: [integration/config/authstar/herald.yaml]
---
# T-0201 Point herald's harness towerBaseUrl at https://

## Work

Change `towerBaseUrl` in `integration/config/authstar/herald.yaml` from `http://tower.authstar.svc.cluster.local:8080` to `https://tower.authstar.svc.cluster.local:8080`, as keep's got in S-0006. herald's `server.ts` already calls tower through `towerFetchFor` from `herald/src/lib/tower-tls.ts`, which verifies tower's SVID against the SPIRE trust bundle (ADR-0113), and `integration/manifests/12-herald.yaml` already mounts the SPIRE socket, so no code or manifest changes. Say in the file's comment that tower answers TLS only and herald verifies its SVID (ADR-0113, I-0006), as keep.yaml's comment does. Waits for nothing.

## Done when

- `integration/config/authstar/herald.yaml` gives `towerBaseUrl` as `https://tower.authstar.svc.cluster.local:8080`.
- Its comment names ADR-0113 and I-0006.

## Notes
