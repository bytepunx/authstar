---
id: T-0204
type: task
nature: remediation
title: Verify herald, web, and steward reach tower over https in the story's namespace, document it, and close I-0006
status: done
parent: S-0037
owner: bytepunx
created: 2026-11-27T23:42:55Z
updated: 2026-11-28T04:23:11Z
transitions:
  - to: ready
    at: 2026-11-28T04:14:08Z
    by: agent-S-0037
  - to: in-progress
    at: 2026-11-28T04:14:08Z
    by: agent-S-0037
  - to: done
    at: 2026-11-28T04:23:11Z
    by: agent-S-0037
stream: S-0037
tags: [integration, kluster, docs]
touches: [integration/README.md, design/issues/I-0006-harness-herald-yaml-and-keep-yaml-point-towerbaseurl-at-http-while-tower-serves.md, design/issues/summary.md]
after: [T-0203]
usage:
  source: log
  seconds: 543
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 64
      output: 638
      cache_read: 6506940
      cache_write: 33501
      cost: 2.5198
---
# T-0204 Verify herald, web, and steward reach tower over https in the story's namespace, document it, and close I-0006

## Work

Deploy the story's branch to its kluster namespace with `flai kluster deploy S-0037 --job` (or the MCP tool `kluster_deploy`) and run its checks with `flai checks run S-0037 --job` (`kluster_checks`). Confirm the deploy's preflight from T-0203 passed, the golden path passes, and herald's, web's, and steward's logs show no tower connection or TLS error (`tower-tls` component, `ECONNRESET`, `socket hang up`, or a certificate error). Where a quick call fits, have herald resolve a tenant's domain from tower, such as with `kubectl exec` and `node` inside herald's pod, and record what it answered.

Update `integration/README.md` where it lists each service's tower URL or config, so it says tower answers TLS only and every Node service calls it over `https://`, verifying its SVID (ADR-0113), and names the check from T-0203.

Close I-0006 with `flai issue close I-0006 --reason "<what fixed it>"`, naming the URLs changed, the check, and the deploy that verified it.

Waits for T-0203: the deploy runs that task's preflight, and the README names its check.

## Done when

- The story's kluster deploy and checks run pass at the branch's head, and the narrative records the herald, web, and steward log lines read.
- `integration/README.md` says every in-cluster tower URL is `https://` and names `scripts/check-harness-tower-urls.sh`.
- I-0006 is closed with a reason naming what fixed it.

## Notes
