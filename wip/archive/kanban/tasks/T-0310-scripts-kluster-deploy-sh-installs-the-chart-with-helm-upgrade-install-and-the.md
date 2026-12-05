---
id: T-0310
type: task
nature: improvement
title: scripts/kluster-deploy.sh installs the chart with helm upgrade --install, and the golden path passes in the default and a story's namespace, fresh and redeployed
status: done
parent: S-0071
owner: bytepunx
created: 2026-11-29T13:48:10Z
updated: 2026-12-04T00:04:03Z
transitions:
  - to: ready
    at: 2026-12-03T22:28:28Z
    by: agent-S-0071
  - to: in-progress
    at: 2026-12-03T22:28:28Z
    by: agent-S-0071
  - to: done
    at: 2026-12-04T00:04:03Z
    by: agent-S-0071
stream: S-0071
tags: [integration]
touches: [scripts/kluster-deploy.sh, scripts/lib-kluster.sh, scripts/kluster-signet.sh, scripts/kluster-signet-push.mjs, scripts/kluster-deploy.test.sh, scripts/test.sh, system-flow.yaml]
after: [T-0307, T-0308, T-0309, T-0311]
usage:
  source: log
  seconds: 3479
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 868
      output: 46165
      cache_read: 15789766
      cache_write: 259387
      cost: 6.0505
---
# T-0310 scripts/kluster-deploy.sh installs the chart with helm upgrade --install, and the golden path passes in the default and a story's namespace, fresh and redeployed

## Work

Behind a variable (`KLUSTER_DEPLOY_CHART=1`, on by default once this task passes), make `scripts/kluster-deploy.sh` run `scripts/kluster-chart-values.sh` and `helm upgrade --install authstar chart --namespace <ns>` with the shared and per-namespace values, `--wait` on the hook Jobs, in place of `kubectl apply` of `integration/manifests/1[0-8]-*.yaml` (keeping `00-namespace.yaml`, `admin-rbac.yaml`, and `18-ws-echo.yaml`). Drop from the deploy what the chart now does: the Postgres and ClickHouse database steps, and from `scripts/kluster-signet.sh` the bundle push and the four policy grants; keep the RabbitMQ vhost and user the chart's check needs, and the operator tokens the golden path reads. Keep the I-0040 restart marks and waits. Run `integration/scripts/scenario-golden-path.sh` against `authstar` and a story's namespace, each after a fresh deploy and after a redeploy over running services. It waits for the values file, the hook image, and the chart options it installs with.

## Done when

- The four golden-path runs pass, with their commands and last lines recorded in this task's Notes
- `KLUSTER_DRY_RUN=1 scripts/kluster-deploy.sh` prints the helm command and no `kubectl apply` of a service manifest

## Notes

Runs in `s-0071`, each a `flai kluster deploy S-0071 --job` followed by `flai checks run S-0071 --job` (the golden path, `integration/scripts/scenario-golden-path.sh`):

| # | Deploy | Commit | Deploy outcome | Golden path, last line |
|---|--------|--------|----------------|------------------------|
| 0 | Manifest path, the baseline the migration starts from | 4b68f641 | passed | not run |
| 1 | Chart over the manifest deploy: 26 objects Helm did not own removed, helm REVISION 1 | b98c96f6 | passed | `golden path complete: 33 passed, 0 failed, 0 skipped` |
| 2 | Redeploy over running services, new tag: REVISION 2, the five I-0040 restarts waited for | 1561d35a | passed | `golden path complete: 33 passed, 0 failed, 0 skipped` |
| 3 | Fresh, after `flai kluster teardown`: REVISION 1, the hook created ADR-0103's 4 grants, the db Job created `s0071_*` | 7118001c | passed | `golden path complete: 33 passed, 0 failed, 0 skipped` |
| 4 | Redeploy over running services at the same tag: REVISION 2, the hook's bundle writes set off in-container signet restarts of tower, keep, herald, chronicle, and portcullis, each waited for (I-0040) | 7118001c | passed | `golden path complete: 33 passed, 0 failed, 0 skipped` |

`KLUSTER_DRY_RUN=1` is covered by `scripts/kluster-deploy.test.sh`: it checks for the helm upgrade --install line and that no service manifest is applied.
