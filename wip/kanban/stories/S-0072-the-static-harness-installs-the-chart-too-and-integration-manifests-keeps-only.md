---
id: S-0072
type: story
nature: improvement
title: The static harness installs the chart too, and integration/manifests keeps only what the chart does not define
status: backlog
parent: E-0007
owner: bytepunx
created: 2026-11-29T13:41:00Z
updated: 2026-12-02T18:54:07Z
transitions: []
tags: [integration]
topics: [release, kluster, helm, integration]
touches: [integration/scripts/deploy.sh, integration/scripts/deploy-local.sh, integration/scripts/provision.sh, integration/scripts/lib-secrets.sh, integration/scripts/lib.sh, integration/values/static.yaml, integration/manifests/01-db-init-job.yaml, integration/manifests/10-tower.yaml, integration/manifests/11-keep.yaml, integration/manifests/11-keep-pricing-sync-cronjob.yaml, integration/manifests/12-herald.yaml, integration/manifests/12-herald-retention-purge-cronjob.yaml, integration/manifests/13-lookout.yaml, integration/manifests/14-chronicle.yaml, integration/manifests/15-steward.yaml, integration/manifests/16-web.yaml, integration/manifests/17-portcullis.yaml, scripts/lib-kluster.sh, scripts/check-harness-tower-urls.sh, scripts/check-harness-tower-urls.test.sh, scripts/README.md, integration/README.md, system-flow.yaml]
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
      seconds: 20
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 9
          output: 63
          cache_read: 305365
          cache_write: 47409
          cost: 0.3752
cost_of_delay:
  value: 82.76
  by: planner-E-0007
  at: 2026-11-29T13:44:22Z
forecast:
  duration: 2h
  delivery: 2026-12-05T07:11:00Z
  basis: "Its own forecast of 2h; 8th in the pull order with an in-progress limit of 2, behind S-0054, S-0064, S-0065, S-0066, S-0067, S-0068, S-0069, S-0070 and S-0071."
  by: flai
  at: 2026-12-02T17:45:49Z
finalized:
  by: bytepunx
  at: 2026-12-02T18:54:07Z
---
# S-0072 The static harness installs the chart too, and integration/manifests keeps only what the chart does not define

## Goal

`integration/scripts/deploy.sh` and `deploy-local.sh` install the chart with a values file, as the kluster deploy does after S-0071, and the per-service manifests, the db-init Job, and the two CronJobs under `integration/manifests/` are deleted, leaving the chart as the one definition of authstar's workloads. Today the static path still applies `manifests/00..18` with `kubectl`, so the drift the epic removes stays in the repository.

## Acceptance criteria
- [ ] `integration/scripts/deploy.sh` and `deploy-local.sh` install the chart with `integration/values/static.yaml`, built on the kluster values file S-0071 writes, and apply nothing under `integration/manifests/` but the namespace, `admin-rbac.yaml`, and `18-ws-echo.yaml`
- [ ] `integration/scripts/provision.sh` no longer creates ADR-0103's policy grants or pushes bundles the chart's hook writes; it keeps only the steps the chart names as prerequisites
- [ ] `integration/manifests/01-db-init-job.yaml`, `10-tower.yaml` to `17-portcullis.yaml`, and the keep and herald CronJob manifests are deleted, and no script, test tier path, or check (`scripts/check-harness-tower-urls.sh`, `scripts/lib-kluster.sh`, `system-flow.yaml`) names them
- [ ] The golden path passes on the static harness, or, where that harness can no longer run on this host, `integration/README.md` says so and the story records why in its Notes
- [ ] `integration/README.md` describes one deploy, through the chart, for both paths

## Tasks
- T-0313 integration/scripts/deploy.sh and deploy-local.sh install the chart with integration/values/static.yaml
- T-0314 integration/scripts/provision.sh keeps only the chart's prerequisites, leaving bundles and policy grants to the hook
- T-0315 The per-service manifests, the db-init Job, and the two CronJob manifests are deleted, and no script, check, or tier names them
- T-0316 The golden path runs on the static harness's chart install, and integration/README.md describes one deploy through the chart

## Notes

- `scripts/check-harness-tower-urls.sh` reads the manifests' tower URLs today; it moves to the values files or goes, with its test.
- `ci.yml`'s `:latest` push on main serves the static harness and kluster's `authstar` profile; whether it stays once this lands is for the thread on E-0007 (TH-0126), not this story.

### Planning

`after` S-0071: this story reads `integration/values/kluster.yaml` and the chart install S-0071 writes into the kluster deploy, builds the static values on them, and deletes the manifests only once the kluster deploy no longer applies them.

Touches, each a file:

| Touch | Source | Why |
|-------|--------|-----|
| `integration/scripts/deploy.sh`, `integration/scripts/deploy-local.sh`, `integration/scripts/lib.sh` | design (criterion 1) | The static deploy |
| `integration/scripts/provision.sh`, `integration/scripts/lib-secrets.sh` | design (criterion 2) | Grants and bundles move to the hook |
| `integration/values/static.yaml` | design (criterion 1) | The static harness's values |
| `integration/manifests/01-db-init-job.yaml`, `10-tower.yaml`, `11-keep.yaml`, `11-keep-pricing-sync-cronjob.yaml`, `12-herald.yaml`, `12-herald-retention-purge-cronjob.yaml`, `13-lookout.yaml`, `14-chronicle.yaml`, `15-steward.yaml`, `16-web.yaml`, `17-portcullis.yaml` | design (criterion 3) | Deleted |
| `scripts/lib-kluster.sh`, `scripts/check-harness-tower-urls.sh`, `scripts/check-harness-tower-urls.test.sh`, `system-flow.yaml` | layout (criterion 3) | Each names the manifests today |
| `scripts/README.md` | co-change | Rows for the check; `flai touches suggest` gives it 9% |
| `integration/README.md` | design (criterion 5) | One deploy |

`flai touches suggest` also lists `scenario-golden-path.sh` and the `integration/config/authstar/*` files, which the chart's values read as they are; and `scripts/kluster-deploy.sh` (5%), which after S-0071 applies only the three kept manifests and needs no change. No folder touch.

Forecast: `flai forecast` gave 52m (111 s per unit of size over 6 done improvement stories, size 28). Raised to 2h: criterion 4 runs the golden path on the static harness, and the static harness has not run since the kluster path replaced it, so bringing it up may need its own round. Delivery 2026-12-01T21:58:00Z is flai's, moved by the 1h08m added.

Cost of delay: `flai cod` gives 82.76 USD a week, this story's share (2h of 14h30m) of E-0007's 600 USD a week from the operator's 4h-a-week input. It stands, though the drift it removes is the harness's alone: a consumer is served once S-0071 lands. See the thread on E-0007 for a proposal to drop the static path.
