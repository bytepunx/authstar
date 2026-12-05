---
id: T-0336
type: task
nature: remediation
title: The chart fills tower's provisioning.adminUpstreamBase with web's service in the release namespace when the values leave it unset, with a render test
status: backlog
parent: S-0078
owner: bytepunx
created: 2026-12-04T22:51:59Z
updated: 2026-12-04T22:51:59Z
transitions: []
stream: S-0078
tags: [chart]
touches: [chart/templates/hook-configmap.yaml, chart/values.yaml, chart/tests/render.test.sh, chart/tests/baseline.yaml]
---
# T-0336 The chart fills tower's provisioning.adminUpstreamBase with web's service in the release namespace when the values leave it unset, with a render test

## Work

In `chart/templates/hook-configmap.yaml`, tower's entry gets `provisioning.adminUpstreamBase` = `http://web.<.Release.Namespace>.svc.cluster.local:<.Values.web.port>` when `tower.config` does not set it. A value the operator sets wins. Do not mutate `.Values`: build a merged copy of tower's config. Say so in a comment on `tower.config` in `chart/values.yaml`.

Add a check to `chart/tests/render.test.sh` that renders into a namespace other than `authstar-platform`. The check asserts that the hook config's tower `provisioning.adminUpstreamBase` names web in that namespace, and that an explicit value is kept. Re-record `chart/tests/baseline.yaml` with `--record` and review the diff. Waits for no task: the chart and tower share no file, and the field's name is fixed in the story's Notes.

## Done when

- `chart/tests/render.test.sh` passes, with the new check failing before the template change.
- The baseline's only change is tower's hook config.

## Notes
