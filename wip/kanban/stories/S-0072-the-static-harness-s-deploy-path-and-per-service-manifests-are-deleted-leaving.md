---
id: S-0072
type: story
nature: improvement
title: The static harness's deploy path and per-service manifests are deleted, leaving the chart and the kluster deploy as the one way to install authstar
status: ready
parent: E-0007
owner: bytepunx
created: 2026-11-29T13:41:00Z
updated: 2026-12-02T20:30:36Z
transitions:
  - to: ready
    at: 2026-12-02T19:09:36Z
    by: bytepunx
blocked:
  - from: 2026-12-02T20:15:20Z
    until: 2026-12-02T20:30:36Z
    reason: needs rewrite
tags: [integration]
topics: [release, kluster, helm, integration]
touches: [integration/scripts/deploy.sh, integration/scripts/deploy-local.sh, integration/scripts/up.sh, integration/scripts/provision.sh, integration/scripts/down.sh, integration/scripts/lib.sh, integration/scripts/lib-secrets.sh, integration/manifests/01-db-init-job.yaml, integration/manifests/10-tower.yaml, integration/manifests/11-keep.yaml, integration/manifests/11-keep-pricing-sync-cronjob.yaml, integration/manifests/12-herald.yaml, integration/manifests/12-herald-retention-purge-cronjob.yaml, integration/manifests/13-lookout.yaml, integration/manifests/14-chronicle.yaml, integration/manifests/15-steward.yaml, integration/manifests/16-web.yaml, integration/manifests/17-portcullis.yaml, scripts/lib-kluster.sh, scripts/check-harness-tower-urls.sh, scripts/check-harness-tower-urls.test.sh, scripts/harness-config.test.mjs, scripts/smoke.sh, scripts/test.sh, scripts/README.md, integration/README.md, system-flow.yaml, Makefile, integration/scripts/scenario-golden-path.sh, integration/manifests/00-namespace.yaml, integration/config/authstar/tower.yaml, integration/config/authstar/lookout.yaml, integration/config/authstar/portcullis.yaml, integration/config/authstar/steward.yaml, integration/config/authstar/web.yaml, scripts/kluster-deploy.sh, scripts/kluster-signet.sh, scripts/kluster-signet-push.mjs, herald/TESTING.md, keep/TESTING.md]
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
    - kind: planner
      seconds: 807
      estimated: true
      models:
        - model: claude-haiku-5-5
          input: 34
          output: 41271
          cache_read: 1243433
          cache_write: 134166
          cost: 0.1587
        - model: claude-opus-5-5
          input: 40
          output: 20224
          cache_read: 2088267
          cache_write: 138252
          cost: 1.9283
    - kind: orchestrator
      seconds: 80
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 42
          output: 259
          cache_read: 1371395
          cache_write: 160391
          cost: 1.6289
cost_of_delay:
  value: 64.29
  by: planner-S-0072
  at: 2026-12-02T20:29:18Z
forecast:
  duration: 1h30m
  delivery: 2026-12-04T01:00:00Z
  basis: "Its own forecast of 1h30m; 5th in the pull order with an in-progress limit of 2, behind S-0065, S-0067, S-0068, S-0069 and S-0071."
  by: flai
  at: 2026-12-02T20:30:09Z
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
- T-0324 S-0072's Notes map each setting the static path configured to the chart value that expresses it, and nothing outside this repository calls the static scripts
- T-0325 The five static deploy scripts are deleted, and lib.sh, lib-secrets.sh, and harness-config.test.mjs keep only what the kluster deploy and the golden path use
- T-0326 Kept scripts, configs, the smoke target, and the services' testing guides name no deleted static-path file, and make smoke runs against a cluster the kluster deploy made
- T-0327 integration/README.md describes one deploy through the chart, scripts/README.md drops the removed rows, and the golden path passes in s-0072 at the story's head

## Notes

- Rewritten 2026-12-02 on the operator's answer to proposal 1 of TH-0126: he does not run the static scripts and they are not to be maintained, on the condition that the chart covers what they did and stays configurable per service. Criterion 5 is that condition. The story no longer ports the static path to the chart, writes no `integration/values/static.yaml`, and runs no golden path on the static harness.
- Tasks T-0313, T-0314, and T-0316 were written for the story as it was and no longer fit; T-0315 still does. The planner revisits them.
- Not checked: whether anything outside this repository calls the static scripts, such as `bytepunx/deploy`'s `apps/authstar-platform` or kluster's `authstar` profile. Search both before deleting, and ask on TH-0126 if either does.
- `provision.sh`, `up.sh`, and `down.sh` are included as the static path's own; if the kluster path or a test turns out to need one, keep it and say why here.
- `ci.yml`'s `:latest` push on main served the static harness and kluster's `authstar` profile; whether it stays once this lands is proposal 2 on TH-0126, not this story.

### Planning

Re-planned 2026-12-02 by planner-S-0072 for the rewritten story.

`after` S-0071: this story reads what S-0071 writes on main. Its `scripts/kluster-deploy.sh` must stop applying `integration/manifests/10-17` before they are deleted (on main today it still globs `1[0-8]-*.yaml`). T-0324 compares the static path with S-0071's `integration/values/kluster.yaml` and the chart options S-0071 adds, such as chronicle's TLS front. S-0068 and S-0069 are not named: S-0071 waits on both, so they are on main first.

Tasks and layers:

| Layer | Task | Criteria | Waits for |
|-------|------|----------|-----------|
| 1 | T-0324 map the static path to the chart; search outside callers | 5 | none |
| 2 | T-0325 delete the five scripts; trim `lib.sh`, `lib-secrets.sh`, the harness test | 1, 3 | T-0324 |
| 2 | T-0315 delete the eleven manifests; the tower-URL check, `lib-kluster.sh`, tiers | 2, 4 | T-0324 |
| 2 | T-0326 rewrite what kept files say of deleted ones; `make smoke` | 4 | T-0324 |
| 3 | T-0327 both READMEs; kluster deploy and golden path at the head | 6, 7 | T-0325, T-0315, T-0326 |

T-0313, T-0314, and T-0316 port the static path, which the rewrite drops. The plan's thread proposes cancelling them. Until that is done they still sit in the layers.

Touches, each a file, no folder:

| Touch | Source | Why |
|-------|--------|-----|
| The five scripts, the eleven manifests, `lib.sh`, `lib-secrets.sh`, `harness-config.test.mjs` | declared | Deleted or trimmed (criteria 1 to 3) |
| `scripts/lib-kluster.sh`, `check-harness-tower-urls.sh` and its test, `system-flow.yaml`, `scripts/test.sh` | declared | `kluster_render` and the tower-URL check read the manifests; the tiers name their paths. No task changes `scripts/test.sh` yet: its harness tier still runs the kept test |
| `scripts/smoke.sh`, `Makefile` | declared | Criterion 4's `make smoke` |
| `integration/README.md`, `scripts/README.md` | declared | Criterion 6 |
| `integration/scripts/scenario-golden-path.sh` | layout, co-change | Its header says `up.sh`, `provision.sh`, and `deploy.sh` must have run. `flai touches suggest` gives it 11% |
| `integration/manifests/00-namespace.yaml`, five of `integration/config/authstar/*.yaml` (tower, lookout, portcullis, steward, web) | layout, co-change | Their comments name `provision.sh` or a deleted manifest. `flai touches suggest` gives the configs 3 to 6% |
| `scripts/kluster-deploy.sh`, `scripts/kluster-signet.sh`, `scripts/kluster-signet-push.mjs` | layout, co-change | Comments that name `provision.sh` or `01-db-init-job.yaml`; S-0071 may clean them first |
| `herald/TESTING.md`, `keep/TESTING.md` | layout | Their CronJob sections name the deleted CronJob manifests and `deploy.sh` |

`flai touches suggest` also lists `docs/contributors/index.md` (5%) and the `chronicle`, `herald`, `keep`, `lookout`, `portcullis`, `steward`, `tower`, and `web` `config.yaml` files under `integration/config/authstar/`. None of them names a deleted file, so none is predicted.

Forecast: `flai forecast` gave 1h8m, size 35. Raised to 1h30m: criterion 7 needs a kluster deploy and a checks run (S-0070's took 11m and 4m), and T-0324 searches two repositories outside this one. TH-0126 put the smaller story at 45m before the inventory and proof criteria were added. Delivery is flai's 2026-12-04T06:30Z, moved by the 22m added.

Cost of delay: 64.29 USD a week, from `flai cod` after the forecast changed: this story's share, 1h30m of 14h, of E-0007's 600 USD a week from the operator's 4h-a-week input. It was 82.76 on the 2h forecast for porting. It stands as flai gives it: deleting the static path removes drift, and the epic's outcome does not wait on it.
