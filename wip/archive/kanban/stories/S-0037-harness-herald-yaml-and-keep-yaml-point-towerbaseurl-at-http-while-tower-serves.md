---
id: S-0037
type: story
nature: remediation
title: "Harness herald.yaml and keep.yaml point towerBaseUrl at http:// while tower serves only https"
status: done
owner: bytepunx
created: 2026-11-15T07:27:57Z
updated: 2026-11-28T04:49:20Z
transitions:
  - to: ready
    at: 2026-11-28T04:09:56Z
    by: alex
  - to: in-progress
    at: 2026-11-28T04:10:12Z
    by: agent-S-0037
  - to: review
    at: 2026-11-28T04:41:29Z
    by: agent-S-0037
  - to: done
    at: 2026-11-28T04:49:20Z
    by: alex
tags: [integration, harness, tls]
topics: [integration, tls]
touches: [integration/config/authstar/herald.yaml, integration/config/authstar/web.yaml, integration/manifests/15-steward.yaml, integration/manifests/16-web.yaml, scripts/check-harness-tower-urls.sh, scripts/check-harness-tower-urls.test.sh, scripts/test.sh, scripts/kluster-deploy.sh, integration/README.md, design/issues/I-0006-harness-herald-yaml-and-keep-yaml-point-towerbaseurl-at-http-while-tower-serves.md, design/issues/summary.md, integration/config/authstar/steward.yaml, scripts/README.md, system-flow.yaml]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1890
  priced_by: harness
  turns:
    - day: 2026-11-28
      ceremony: 4
      test_runs: 1
      hand_edits: 1
      work: 114
  models:
    - model: claude-opus-5-5
      input: 250
      output: 38549
      cache_read: 25096149
      cache_write: 249130
      cost: 7.7842
  strategic:
    - kind: planner
      seconds: 185
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 104
          output: 18202
          cache_read: 5876383
          cache_write: 107444
          cost: 3.0263
    - kind: orchestrator
      seconds: 73
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 41
          output: 297
          cache_read: 1370697
          cache_write: 169695
          cost: 1.6907
cost_of_delay:
  inputs:
    time_lost_per_cycle: 13m
    by: flai
    at: 2026-11-15T07:27:57Z
  value: 32.5
  by: planner-S-0037
  at: 2026-11-27T23:42:13Z
forecast:
  duration: 1h30m
  delivery: 2026-11-29T05:40:00Z
  basis: "Its own forecast of 1h30m; 7th in the pull order with an in-progress limit of 4, behind S-0029, S-0032, S-0033, S-0034, S-0035 and S-0036."
  by: flai
  at: 2026-11-28T03:26:06Z
finalized:
  by: alex
  at: 2026-11-28T04:09:43Z
---
# S-0037 Harness herald.yaml and keep.yaml point towerBaseUrl at http:// while tower serves only https

## Goal

This story remediates [I-0006](../../../design/issues/I-0006-harness-herald-yaml-and-keep-yaml-point-towerbaseurl-at-http-while-tower-serves.md), "Harness herald.yaml and keep.yaml point towerBaseUrl at http:// while tower serves only https". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0006 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0006 is closed with `flai issue close I-0006 --reason` saying what fixed it

## Tasks
- T-0201 Point herald's harness towerBaseUrl at https://
- T-0202 Point web's and steward's harness tower URLs at https://
- T-0203 Harness check fails on an http:// tower URL, run by the scripts tier and the kluster deploy
- T-0204 Verify herald, web, and steward reach tower over https in the story's namespace, document it, and close I-0006

## Notes

Cost of delay inputs set by flai from I-0006. time_lost_per_cycle 13m: 15m per occurrence × 1 occurrence ÷ 1.2 cycles of 168h (first reported 2026-11-06T18:09:52Z, 8.6 days before this story).

### Planning

Proposed solution, from I-0006's one instance and the tree on 2026-11-27:

- keep's half is fixed already: `integration/config/authstar/keep.yaml` says `https://` since S-0006 (b7117c91), and S-0015 (150fe720) dropped `NODE_TLS_REJECT_UNAUTHORIZED` once keep verified tower's SVID through `tower-tls.ts` (ADR-0113).
- herald's half stands: `integration/config/authstar/herald.yaml` still says `http://tower.authstar.svc.cluster.local:8080`. herald's `server.ts` already calls tower through `towerFetchFor`, and `integration/manifests/12-herald.yaml` already mounts the SPIRE socket, so the value alone changes.
- The same cause holds for web and steward: `integration/config/authstar/web.yaml` and `integration/manifests/16-web.yaml` give web `http://` for tower, and `integration/manifests/15-steward.yaml` gives steward `TOWER_URL` `http://`. Both hold `tower-tls.ts` and mount the SPIRE socket. The plan fixes them too; the plan's thread asks whether to keep them in.
- The test that reproduces the cause is a harness check, `scripts/check-harness-tower-urls.sh`, which fails on any tower URL under `integration/config/authstar/` or `integration/manifests/` that is not `https://`. It runs in the scripts tier through `scripts/test.sh` and as a preflight of `scripts/kluster-deploy.sh`, so no deploy ships the cause again.

Touches:

| Touch | Source |
|-------|--------|
| `integration/config/authstar/herald.yaml` | design: I-0006's instance |
| `integration/config/authstar/web.yaml`, `integration/manifests/16-web.yaml`, `integration/manifests/15-steward.yaml` | layout: the same `http://` tower URL found in the tree; co-change 53% with herald's files |
| `scripts/check-harness-tower-urls.sh`, `scripts/check-harness-tower-urls.test.sh` | layout: new files, named after `scripts/check-install-scripts.sh` and `scripts/kluster-teardown.test.sh` |
| `scripts/test.sh` | layout: runs the scripts tier's tests by name |
| `scripts/kluster-deploy.sh` | layout: the deploy's preflight |
| `integration/README.md` | co-change 27%; documents each service's tower URL |
| `design/issues/I-0006-…md`, `design/issues/summary.md` | criterion 2: `flai issue close` writes both |

No folder touch and no `after`: the story reads no other open story's output.

Figures:

- Forecast 1h30m, raised from `flai forecast`'s 53m: the last task deploys to the story's kluster namespace and runs its checks, which take minutes each, and the check script needs a test of its own.
- Cost of delay 32.50 USD a week, as `flai cod` gives it from the operator's input `time_lost_per_cycle` 13m at 150 USD an hour: it stands, since the input reflects one instance in about a cycle and nothing since.

### Verification

- Both criteria were verified at 43f0372. On s-0037, the deploy's new preflight (`scripts/check-harness-tower-urls.sh`) and the golden-path check passed. herald's, web's, and steward's logs held no tower or TLS error. From herald's pod, `GET /tenants/acme` through its `tower-tls.js` answered 200 over https and failed with `UND_ERR_SOCKET` over http. On main's harness files the check names all five http URLs; on the branch it passes.
- After S-0052's acceptance, the branch was rebased cleanly onto main, and the close-out passed at 7c2f038. A redeploy at head (job S-0037-deploy-20261128T043328Z) was still queued behind other namespaces' jobs at the move to review. The review deploy checks the namespace at head (D-0072).
