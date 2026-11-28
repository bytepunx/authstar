---
id: T-0202
type: task
nature: remediation
title: "Point web's and steward's harness tower URLs at https://"
status: done
parent: S-0037
owner: bytepunx
created: 2026-11-27T23:42:35Z
updated: 2026-11-28T04:11:42Z
transitions:
  - to: ready
    at: 2026-11-28T04:11:19Z
    by: agent-S-0037
  - to: in-progress
    at: 2026-11-28T04:11:19Z
    by: agent-S-0037
  - to: done
    at: 2026-11-28T04:11:42Z
    by: agent-S-0037
stream: S-0037
tags: [integration, web, steward]
touches: [integration/config/authstar/web.yaml, integration/manifests/16-web.yaml, integration/manifests/15-steward.yaml, integration/config/authstar/steward.yaml]
usage:
  source: log
  seconds: 23
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 6
      output: 95
      cache_read: 331052
      cache_write: 10109
      cost: 0.1315
---
# T-0202 Point web's and steward's harness tower URLs at https://

## Work

web and steward call tower over `http://` in the harness too, the cause I-0006 names: `towerBaseUrl` in `integration/config/authstar/web.yaml`, `TOWER_BASE_URL` in `integration/manifests/16-web.yaml`, and `TOWER_URL` in `integration/manifests/15-steward.yaml`. Change each to `https://tower.authstar.svc.cluster.local:8080`. Both hold `src/lib/server/tower-tls.ts` and mount the SPIRE socket, so they verify tower's SVID (ADR-0113). Leave `publicTowerBaseUrl` and `PUBLIC_TOWER_BASE_URL` alone: they are the browser's port-forward to `localhost`, not the in-cluster Service. Read `web/src/hooks.server.ts` and `steward/src/hooks.server.ts` first to confirm each calls tower through `towerFetchFor` for an `https://` URL; if one does not, stop and say so on the plan's thread. Waits for nothing: its files are its own.

## Done when

- No in-cluster tower URL in `integration/config/authstar/web.yaml`, `integration/manifests/16-web.yaml`, or `integration/manifests/15-steward.yaml` is `http://`.
- The public localhost URLs are unchanged.

## Notes
