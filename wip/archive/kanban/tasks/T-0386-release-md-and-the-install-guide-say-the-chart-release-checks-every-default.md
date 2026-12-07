---
id: T-0386
type: task
nature: remediation
title: release.md and the install guide say the chart release checks every default image anonymously and waits for it
status: done
parent: S-0088
owner: bytepunx
created: 2026-12-05T20:14:49Z
updated: 2026-12-07T22:47:36Z
transitions:
  - to: ready
    at: 2026-12-07T22:47:15Z
    by: agent-S-0088
  - to: in-progress
    at: 2026-12-07T22:47:15Z
    by: agent-S-0088
  - to: done
    at: 2026-12-07T22:47:36Z
    by: agent-S-0088
stream: S-0088
tags: [chart, release, docs]
touches: [design/system/release.md, docs/operators/install.md]
after: [T-0384, T-0385]
usage:
  source: log
  seconds: 21
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 10
      output: 2510
      cache_read: 895108
      cache_write: 13193
      cost: 0.3348
---
# T-0386 release.md and the install guide say the chart release checks every default image anonymously and waits for it

## Work

- `design/system/release.md` § Default image tags: the package step reads every default image, the hook's included, anonymously, and waits up to `CHART_PACKAGE_IMAGE_WAIT` seconds for one still building (1200 in `release-chart.yml`). Replace the paragraph on tags that predate `release-images.yml` with what T-0385 found: those images are now published, and a repository must be public for the chart's defaults to pull. Bump `updated`.
- `docs/operators/install.md` § Choose the chart version: in the row on I-0070, say what fixed it and that the next chart release carries the fix. Keep the advice to use the first version after 0.1.0. Bump `updated`.

Waits for T-0384, whose wait it describes, and T-0385, whose published images it states.

## Done when

- Both documents describe the guard as the code of T-0381 and T-0384 runs it.
- `flai test design/system/release.md docs/operators/install.md` passes.

## Notes
