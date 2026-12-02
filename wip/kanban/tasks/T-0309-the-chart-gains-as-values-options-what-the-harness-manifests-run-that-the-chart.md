---
id: T-0309
type: task
nature: improvement
title: The chart gains, as values options, what the harness manifests run that the chart lacks, such as chronicle's in-pod TLS front
status: backlog
parent: S-0071
owner: bytepunx
created: 2026-11-29T13:47:59Z
updated: 2026-11-29T13:48:04Z
transitions: []
stream: S-0071
tags: [integration]
touches: [chart/values.yaml, chart/templates/_helpers.tpl, chart/templates/chronicle/deployment.yaml, chart/tests/render.test.sh]
after: [T-0307]
---
# T-0309 The chart gains, as values options, what the harness manifests run that the chart lacks, such as chronicle's in-pod TLS front

## Work

Compare each of `integration/manifests/10-tower.yaml` to `17-portcullis.yaml` with the chart's render under the values `scripts/kluster-chart-values.sh` writes, and list every difference in this task's Notes. For each the harness needs, such as chronicle's in-pod TLS front serving the tenant's JWKS (`14-chronicle.yaml`), extra containers, volumes, or environment, add a values option to the chart (off by default) or record why it stays in the harness values. Check each option in `chart/tests/render.test.sh`. It waits for the values task, whose output it renders with; it runs beside the build task. Where it needs a template besides chronicle's, widen its touches.

## Done when

- The Notes list every difference and what was done with it
- `flai test chart/values.yaml` passes with the new options checked

## Notes
