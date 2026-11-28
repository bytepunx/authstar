---
id: T-0230
type: task
nature: remediation
title: Tower's readiness and liveness probes call /_ready and /_health over HTTPS, in the harness manifest and the chart
status: done
parent: S-0053
owner: bytepunx
created: 2026-11-28T04:45:32Z
updated: 2026-11-28T05:24:48Z
transitions:
  - to: ready
    at: 2026-11-28T05:16:31Z
    by: agent-S-0053
  - to: in-progress
    at: 2026-11-28T05:21:31Z
    by: agent-S-0053
  - to: done
    at: 2026-11-28T05:24:48Z
    by: agent-S-0053
stream: S-0053
tags: [tower, kluster]
touches: [integration/manifests/10-tower.yaml, chart/templates/tower/deployment.yaml]
after: [T-0229]
usage:
  source: log
  seconds: 197
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 11
      output: 2371
      cache_read: 939163
      cache_write: 10353
      cost: 0.3094
---
# T-0230 Tower's readiness and liveness probes call /_ready and /_health over HTTPS, in the harness manifest and the chart

## Work

Replace tower's `tcpSocket` probes in `integration/manifests/10-tower.yaml` with `httpGet` probes, `scheme: HTTPS`: readiness on `/_ready`, liveness on `/_health`. Tower asks for a client certificate but does not require one (`requestCert: true, rejectUnauthorized: false` in `tower/src/lib/build-app.ts`), so the kubelet's probe needs none. Keep the comment's reason for a liveness probe, and say why readiness now checks the database: I-0051's restart passed a TCP probe while tower's queries stalled.

Give `chart/templates/tower/deployment.yaml`, which has no probes, the same two. The golden path's `pods_ready` in `integration/scripts/lib.sh` reads container readiness, so it waits on `/_ready` with no change of its own.

Waits for T-0229, whose routes the probes call.

## Done when

- Both files probe `/_ready` and `/_health` over HTTPS.
- `helm template` of the chart renders the probes, and `flai test` on the task's paths passes.

## Notes
