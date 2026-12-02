---
id: T-0288
type: task
nature: improvement
title: chart/tests/render.test.sh renders the chart against a recorded baseline, and a chart test tier runs it
status: done
parent: S-0066
owner: bytepunx
created: 2026-11-29T13:45:17Z
updated: 2026-12-02T19:11:15Z
transitions:
  - to: ready
    at: 2026-12-02T19:10:10Z
    by: agent-S-0066
  - to: in-progress
    at: 2026-12-02T19:10:10Z
    by: agent-S-0066
  - to: done
    at: 2026-12-02T19:11:15Z
    by: agent-S-0066
stream: S-0066
tags: [chart]
touches: [chart/tests/render.test.sh, chart/tests/baseline.yaml, system-flow.yaml]
usage:
  source: log
  seconds: 65
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 21
      output: 6387
      cache_read: 1573599
      cache_write: 36098
      cost: 0.7055
---
# T-0288 chart/tests/render.test.sh renders the chart against a recorded baseline, and a chart test tier runs it

## Work

Write `chart/tests/render.test.sh`, POSIX `sh` under `set -eu`, which runs `helm template` of `chart/` with a fixed values file and compares the output with `chart/tests/baseline.yaml`, recorded from the chart as it is at main before any key moves, and which later stories extend with their own checks. Add a `chart` test tier to `system-flow.yaml` with `flai manifest set`, whose paths are `chart/**` but `chart/hook/**`, running the test. It waits for nothing; T-0289 moves the keys against this baseline.

## Done when

- `flai test chart/values.yaml` runs the `chart` tier and passes on the chart as it is
- `chart/tests/baseline.yaml` is the render of main's chart, and changing a value in `chart/values.yaml` makes the test fail with the diff

## Notes
