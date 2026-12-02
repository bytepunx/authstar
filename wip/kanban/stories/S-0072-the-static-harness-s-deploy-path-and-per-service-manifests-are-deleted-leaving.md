---
id: S-0072
type: story
nature: improvement
title: The static harness's deploy path and per-service manifests are deleted, leaving the chart and the kluster deploy as the one way to install authstar
status: ready
parent: E-0007
owner: bytepunx
created: 2026-11-29T13:41:00Z
updated: 2026-12-02T20:16:41Z
transitions:
  - to: ready
    at: 2026-12-02T19:09:36Z
    by: bytepunx
blocked:
  - from: 2026-12-02T20:15:20Z
    reason: needs rewrite
tags: [integration]
topics: [release, kluster, helm, integration]
touches: [integration/scripts/deploy.sh, integration/scripts/deploy-local.sh, integration/scripts/up.sh, integration/scripts/provision.sh, integration/scripts/down.sh, integration/scripts/lib.sh, integration/scripts/lib-secrets.sh, integration/manifests/01-db-init-job.yaml, integration/manifests/10-tower.yaml, integration/manifests/11-keep.yaml, integration/manifests/11-keep-pricing-sync-cronjob.yaml, integration/manifests/12-herald.yaml, integration/manifests/12-herald-retention-purge-cronjob.yaml, integration/manifests/13-lookout.yaml, integration/manifests/14-chronicle.yaml, integration/manifests/15-steward.yaml, integration/manifests/16-web.yaml, integration/manifests/17-portcullis.yaml, scripts/lib-kluster.sh, scripts/check-harness-tower-urls.sh, scripts/check-harness-tower-urls.test.sh, scripts/harness-config.test.mjs, scripts/smoke.sh, scripts/test.sh, scripts/README.md, integration/README.md, system-flow.yaml, Makefile]
after: [S-0071]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: sum
  seconds: 0
  models: []
  strategic:
    - kind: orchestrator
      seconds: 31
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 16
          output: 122
          cache_read: 493370
          cache_write: 71313
          cost: 0.6007
cost_of_delay:
  value: 82.76
  by: planner-E-0007
  at: 2026-11-29T13:44:22Z
forecast:
  duration: 2h
  delivery: 2026-12-04T11:26:00Z
  basis: "Its own forecast of 2h; 7th in the pull order with an in-progress limit of 2, behind S-0065, S-0066, S-0067, S-0068, S-0069, S-0070 and S-0071."
  by: flai
  at: 2026-12-02T19:02:51Z
finalized:
  by: bytepunx
  at: 2026-12-02T18:54:07Z
---
# S-0072 The static harness's deploy path and per-service manifests are deleted, leaving the chart and the kluster deploy as the one way to install authstar

## Goal

The static harness's own deploy path is deleted and not ported to the chart: `integration/scripts/up.sh`, `provision.sh`, `deploy.sh`, `deploy-local.sh`, and `down.sh`, with the per-service manifests, the db-init Job, and the two CronJob manifests under `integration/manifests/`. After S-0071 the kluster deploy installs authstar from the chart, so the chart is then the one definition of authstar's workloads and `flai kluster deploy` the one way this repository stands the stack up. Today the static path still applies `manifests/00..18` with `kubectl`, nobody runs it, and it has not run since the kluster path replaced it, so it is drift kept for no one (the operator's answer on TH-0126, 2026-12-02).

## Acceptance criteria
- [ ] `integration/scripts/deploy.sh`, `deploy-local.sh`, `up.sh`, `provision.sh`, and `down.sh` are deleted, and what the kluster deploy, its tests, or the golden path still use of the static harness stays and still passes: `integration/scripts/lib.sh`, `lib-secrets.sh`, `harness-tls.sh`, `scenario-golden-path.sh`, `ws-echo-upstream.mjs`, `ws-client.mjs`, and `integration/config/authstar/`
- [ ] `integration/manifests/01-db-init-job.yaml`, `10-tower.yaml` to `17-portcullis.yaml`, and the keep and herald CronJob manifests are deleted; `00-namespace.yaml`, `admin-rbac.yaml`, and `18-ws-echo.yaml`, which the kluster deploy applies beside the chart after S-0071, stay
- [ ] Functions and variables in `integration/scripts/lib.sh` and `lib-secrets.sh` that only the deleted scripts called are removed, and `scripts/harness-config.test.mjs` no longer tests them
- [ ] No script, test, test tier path, check, workflow, or `Makefile` target names a deleted file: `scripts/check-harness-tower-urls.sh` and its test read the chart's values files or are removed with their tier paths, and `scripts/smoke.sh` and `make smoke` say the golden path runs against a cluster the kluster deploy made
- [ ] Before anything is deleted, the story's Notes list each thing the static path configured (per-service image, replicas, resources, environment, config, secrets, pull secret, TLS, CronJob schedules) and where the chart's values express it; one the chart cannot express is asked about on TH-0126 and nothing is deleted until it is answered
- [ ] `integration/README.md` describes one deploy, the kluster deploy through the chart, and no longer documents the static path; `scripts/README.md` drops the rows of what was removed
- [ ] The golden path passes in the story's kluster namespace at the story's head

## Tasks
- T-0313 integration/scripts/deploy.sh and deploy-local.sh install the chart with integration/values/static.yaml
- T-0314 integration/scripts/provision.sh keeps only the chart's prerequisites, leaving bundles and policy grants to the hook
- T-0315 The per-service manifests, the db-init Job, and the two CronJob manifests are deleted, and no script, check, or tier names them
- T-0316 The golden path runs on the static harness's chart install, and integration/README.md describes one deploy through the chart

## Notes

- Rewritten 2026-12-02 on the operator's answer to proposal 1 of TH-0126: he does not run the static scripts and they are not to be maintained, on the condition that the chart covers what they did and stays configurable per service. Criterion 5 is that condition. The story no longer ports the static path to the chart, writes no `integration/values/static.yaml`, and runs no golden path on the static harness.
- Tasks T-0313, T-0314, and T-0316 were written for the story as it was and no longer fit; T-0315 still does. The planner revisits them.
- Not checked: whether anything outside this repository calls the static scripts, such as `bytepunx/deploy`'s `apps/authstar-platform` or kluster's `authstar` profile. Search both before deleting, and ask on TH-0126 if either does.
- `provision.sh`, `up.sh`, and `down.sh` are included as the static path's own; if the kluster path or a test turns out to need one, keep it and say why here.
- `ci.yml`'s `:latest` push on main served the static harness and kluster's `authstar` profile; whether it stays once this lands is proposal 2 on TH-0126, not this story.

### Planning

`after` S-0071: the per-service manifests are deleted only once the kluster deploy no longer applies them, and criterion 5 compares the static path with the chart install S-0071 writes.

Touches are the files deleted, the shared libraries trimmed, and everything that names them. The forecast and cost of delay below predate the rewrite: TH-0126 put the smaller story at about 45m against the 2h forecast for porting, and the planner sets both again.
