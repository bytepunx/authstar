---
id: T-0384
type: task
nature: remediation
title: A chart release waits, bounded, for its default images instead of packaging while they build
status: done
parent: S-0088
owner: bytepunx
created: 2026-12-05T20:14:37Z
updated: 2026-12-07T22:35:15Z
transitions:
  - to: ready
    at: 2026-12-07T22:34:13Z
    by: agent-S-0088
  - to: in-progress
    at: 2026-12-07T22:34:14Z
    by: agent-S-0088
  - to: done
    at: 2026-12-07T22:35:15Z
    by: agent-S-0088
stream: S-0088
tags: [chart, release, ci]
touches: [scripts/chart-package.sh, scripts/chart-package.test.sh, ".github/workflows/release-chart.yml"]
after: [T-0381]
usage:
  source: log
  seconds: 61
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 11
      output: 3723
      cache_read: 704187
      cache_write: 22722
      cost: 0.3971
---
# T-0384 A chart release waits, bounded, for its default images instead of packaging while they build

## Work

`flai release --pending` pushes the chart's tag with the image tags it releases, so `release-chart.yml` packages the chart while `release-images.yml` is still building those images. With the guard of T-0381 running, such a release would fail instead of waiting.

- `scripts/chart-package.sh` passes `--wait <seconds>` to `aggregate-manifest.mjs --require-images` from `CHART_PACKAGE_IMAGE_WAIT`, default 0, and says so in its header comment.
- `.github/workflows/release-chart.yml` sets `CHART_PACKAGE_IMAGE_WAIT` to 1200 on the package step, above the slowest image build seen (herald's, 5m29s on 2026-12-03), and gives the job a `timeout-minutes` above it.
- `scripts/chart-package.test.sh` checks that the variable reaches the aggregation command, through the `CHART_PACKAGE_AGGREGATE` stub.

Waits for T-0381: it passes the `--wait` option T-0381 adds.

## Done when

- `flai test scripts/chart-package.sh scripts/chart-package.test.sh` passes.
- `release-chart.yml` waits up to 1200 s for an image still building, and fails naming any default image not readable anonymously after that.

## Notes
