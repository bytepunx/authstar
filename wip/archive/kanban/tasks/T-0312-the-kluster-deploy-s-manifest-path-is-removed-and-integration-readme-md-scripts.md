---
id: T-0312
type: task
nature: improvement
title: The kluster deploy's manifest path is removed, and integration/README.md, scripts/README.md, and design/tech/helm.md say the harness installs the chart
status: done
parent: S-0071
owner: bytepunx
created: 2026-11-29T13:48:20Z
updated: 2026-12-04T00:04:06Z
transitions:
  - to: ready
    at: 2026-12-03T22:33:08Z
    by: agent-S-0071
  - to: in-progress
    at: 2026-12-03T22:33:08Z
    by: agent-S-0071
  - to: done
    at: 2026-12-04T00:04:06Z
    by: agent-S-0071
stream: S-0071
tags: [integration]
touches: [scripts/kluster-deploy.sh, scripts/kluster-deploy.test.sh, integration/README.md, scripts/README.md, design/tech/helm.md, system-flow.yaml, integration/values/kluster.yaml, scripts/harness-config.test.mjs, scripts/kluster-chart-values.sh, scripts/kluster-signet-push.mjs, scripts/kluster-signet.sh, scripts/lib-kluster.sh]
after: [T-0310]
usage:
  source: log
  seconds: 3202
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 750
      output: 39892
      cache_read: 13644332
      cache_write: 224143
      cost: 5.2284
---
# T-0312 The kluster deploy's manifest path is removed, and integration/README.md, scripts/README.md, and design/tech/helm.md say the harness installs the chart

## Work

Remove `KLUSTER_DEPLOY_CHART` and the `kubectl apply` path from `scripts/kluster-deploy.sh` once the golden path has passed on the chart. Rewrite `integration/README.md`'s deploy row and its "Waiting for the restarts" section for the chart install, name `integration/values/kluster.yaml` and `scripts/kluster-chart-values.sh`, and add their rows to `scripts/README.md`. Add the harness to `design/tech/helm.md`'s uses, or write the file if S-0067 has not. Add the new scripts and values file to the `scripts` and `harness` tiers' paths in `system-flow.yaml` with `flai manifest set`. It waits for the deploy and the teardown, whose behaviour it documents and whose fallback it removes.

## Done when

- `grep` finds no `KLUSTER_DEPLOY_CHART` and no apply of `integration/manifests/1[0-7]` in `scripts/`
- `flai test scripts/kluster-deploy.sh` passes, and the markdown lint passes on the three documents

## Notes
