---
id: T-0310
type: task
nature: improvement
title: scripts/kluster-deploy.sh installs the chart with helm upgrade --install, and the golden path passes in the default and a story's namespace, fresh and redeployed
status: in-progress
parent: S-0071
owner: bytepunx
created: 2026-11-29T13:48:10Z
updated: 2026-12-03T22:32:48Z
transitions:
  - to: ready
    at: 2026-12-03T22:28:28Z
    by: agent-S-0071
  - to: in-progress
    at: 2026-12-03T22:28:28Z
    by: agent-S-0071
stream: S-0071
tags: [integration]
touches: [scripts/kluster-deploy.sh, scripts/lib-kluster.sh, scripts/kluster-signet.sh, scripts/kluster-signet-push.mjs, scripts/kluster-deploy.test.sh, scripts/test.sh, system-flow.yaml]
after: [T-0307, T-0308, T-0309, T-0311]
usage:
  source: log
  seconds: 419
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 65
      output: 28403
      cache_read: 6524590
      cache_write: 95464
      cost: 2.5063
---
# T-0310 scripts/kluster-deploy.sh installs the chart with helm upgrade --install, and the golden path passes in the default and a story's namespace, fresh and redeployed

## Work

Behind a variable (`KLUSTER_DEPLOY_CHART=1`, on by default once this task passes), make `scripts/kluster-deploy.sh` run `scripts/kluster-chart-values.sh` and `helm upgrade --install authstar chart --namespace <ns>` with the shared and per-namespace values, `--wait` on the hook Jobs, in place of `kubectl apply` of `integration/manifests/1[0-8]-*.yaml` (keeping `00-namespace.yaml`, `admin-rbac.yaml`, and `18-ws-echo.yaml`). Drop from the deploy what the chart now does: the Postgres and ClickHouse database steps, and from `scripts/kluster-signet.sh` the bundle push and the four policy grants; keep the RabbitMQ vhost and user the chart's check needs, and the operator tokens the golden path reads. Keep the I-0040 restart marks and waits. Run `integration/scripts/scenario-golden-path.sh` against `authstar` and a story's namespace, each after a fresh deploy and after a redeploy over running services. It waits for the values file, the hook image, and the chart options it installs with.

## Done when

- The four golden-path runs pass, with their commands and last lines recorded in this task's Notes
- `KLUSTER_DRY_RUN=1 scripts/kluster-deploy.sh` prints the helm command and no `kubectl apply` of a service manifest

## Notes
