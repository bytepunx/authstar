---
id: T-0312
type: task
nature: improvement
title: The kluster deploy's manifest path is removed, and integration/README.md, scripts/README.md, and design/tech/helm.md say the harness installs the chart
status: backlog
parent: S-0071
owner: bytepunx
created: 2026-11-29T13:48:20Z
updated: 2026-11-29T13:48:20Z
transitions: []
stream: S-0071
tags: [integration]
touches: [scripts/kluster-deploy.sh, integration/README.md, scripts/README.md, design/tech/helm.md, system-flow.yaml]
after: [T-0310, T-0311]
---
# T-0312 The kluster deploy's manifest path is removed, and integration/README.md, scripts/README.md, and design/tech/helm.md say the harness installs the chart

## Work

Remove `KLUSTER_DEPLOY_CHART` and the `kubectl apply` path from `scripts/kluster-deploy.sh` once the golden path has passed on the chart. Rewrite `integration/README.md`'s deploy row and its "Waiting for the restarts" section for the chart install, name `integration/values/kluster.yaml` and `scripts/kluster-chart-values.sh`, and add their rows to `scripts/README.md`. Add the harness to `design/tech/helm.md`'s uses, or write the file if S-0067 has not. Add the new scripts and values file to the `scripts` and `harness` tiers' paths in `system-flow.yaml` with `flai manifest set`. It waits for the deploy and the teardown, whose behaviour it documents and whose fallback it removes.

## Done when

- `grep` finds no `KLUSTER_DEPLOY_CHART` and no apply of `integration/manifests/1[0-7]` in `scripts/`
- `flai test scripts/kluster-deploy.sh` passes, and the markdown lint passes on the three documents

## Notes
