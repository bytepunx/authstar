---
id: T-0308
type: task
nature: improvement
title: The kluster build builds and imports the chart's hook image under the same tag as the eight services
status: done
parent: S-0071
owner: bytepunx
created: 2026-11-29T13:47:54Z
updated: 2026-12-03T22:15:45Z
transitions:
  - to: ready
    at: 2026-12-03T22:14:26Z
    by: agent-S-0071
  - to: in-progress
    at: 2026-12-03T22:14:26Z
    by: agent-S-0071
  - to: done
    at: 2026-12-03T22:15:45Z
    by: agent-S-0071
stream: S-0071
tags: [integration]
touches: [scripts/kluster-build.sh, scripts/test-kluster-build.sh, system-flow.yaml]
usage:
  source: log
  seconds: 79
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 23
      output: 1215
      cache_read: 415566
      cache_write: 6827
      cost: 0.1592
---
# T-0308 The kluster build builds and imports the chart's hook image under the same tag as the eight services

## Work

Let `scripts/kluster-build.sh hook` build `chart/hook/Dockerfile` as `docker.io/bytepunx/authstar-chart-hook:$FLAI_KLUSTER_TAG`, or the repository S-0067 settles, and import it as it does a service's. Add a `hook` entry to the manifest's `kluster.components` with `flai manifest set`, and cover the hook in `scripts/test-kluster-build.sh`. It waits for nothing and runs beside the values and chart tasks.

## Done when

- `flai test scripts/kluster-build.sh` passes with the hook case
- `flai kluster build` for the hook imports the image into the cluster, recorded in this task's Notes

## Notes
