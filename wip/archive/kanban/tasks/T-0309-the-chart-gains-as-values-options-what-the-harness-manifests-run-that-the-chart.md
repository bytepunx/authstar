---
id: T-0309
type: task
nature: improvement
title: The chart gains, as values options, what the harness manifests run that the chart lacks, such as chronicle's in-pod TLS front
status: done
parent: S-0071
owner: bytepunx
created: 2026-11-29T13:47:59Z
updated: 2026-12-03T22:27:32Z
transitions:
  - to: ready
    at: 2026-12-03T22:20:43Z
    by: agent-S-0071
  - to: in-progress
    at: 2026-12-03T22:20:43Z
    by: agent-S-0071
  - to: done
    at: 2026-12-03T22:27:32Z
    by: agent-S-0071
stream: S-0071
tags: [integration]
touches: [chart/values.yaml, chart/templates/_helpers.tpl, chart/templates/chronicle/deployment.yaml, chart/tests/render.test.sh, chart/templates/hook-configmap.yaml, chart/templates/hook-secret.yaml, chart/tests/baseline.yaml, chart/README.md, integration/values/kluster.yaml, scripts/kluster-chart-values.sh, scripts/kluster-chart-values.test.sh, scripts/kluster-signet-push.mjs, integration/scripts/chronicle-tls-front.mjs, chart/templates/herald/deployment.yaml, chart/templates/keep/deployment.yaml, chart/templates/lookout/deployment.yaml, chart/templates/portcullis/deployment.yaml, chart/templates/steward/deployment.yaml, chart/templates/tower/deployment.yaml, chart/templates/web/deployment.yaml]
after: [T-0307]
usage:
  source: log
  seconds: 409
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 527
      output: 28037
      cache_read: 9589617
      cache_write: 157534
      cost: 3.6747
---
# T-0309 The chart gains, as values options, what the harness manifests run that the chart lacks, such as chronicle's in-pod TLS front

## Work

Compare each of `integration/manifests/10-tower.yaml` to `17-portcullis.yaml` with the chart's render under the values `scripts/kluster-chart-values.sh` writes, and list every difference in this task's Notes. For each the harness needs, such as chronicle's in-pod TLS front serving the tenant's JWKS (`14-chronicle.yaml`), extra containers, volumes, or environment, add a values option to the chart (off by default) or record why it stays in the harness values. Check each option in `chart/tests/render.test.sh`. It waits for the values task, whose output it renders with; it runs beside the build task. Where it needs a template besides chronicle's, widen its touches.

## Done when

- The Notes list every difference and what was done with it
- `flai test chart/values.yaml` passes with the new options checked

## Notes
