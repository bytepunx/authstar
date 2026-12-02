---
id: T-0290
type: task
nature: improvement
title: Chart.yaml names the chart authstar in this repository, and an ADR records where the chart lives and how signet relates to it
status: done
parent: S-0066
owner: bytepunx
created: 2026-11-29T13:45:39Z
updated: 2026-12-02T19:16:03Z
transitions:
  - to: ready
    at: 2026-12-02T19:13:46Z
    by: agent-S-0066
  - to: in-progress
    at: 2026-12-02T19:13:46Z
    by: agent-S-0066
  - to: done
    at: 2026-12-02T19:16:03Z
    by: agent-S-0066
stream: S-0066
tags: [chart]
touches: [chart/Chart.yaml, chart/templates/_helpers.tpl, chart/tests/baseline.yaml, chart/README.md, design/adrs/README.md, design/system/overview.md, design/adrs/0118-the-authstar-chart-lives-in-this-repository-under-chart-named-authstar-and.md, design/tech/README.md, design/tech/helm.md]
after: [T-0289]
usage:
  source: log
  seconds: 137
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 38
      output: 11635
      cache_read: 2866580
      cache_write: 65758
      cost: 1.2852
---
# T-0290 Chart.yaml names the chart authstar in this repository, and an ADR records where the chart lives and how signet relates to it

## Work

Set `chart/Chart.yaml`'s `name` to `authstar` and its `home` and `sources` to `https://github.com/bytepunx/authstar`, and the `app.kubernetes.io/name` label in `_helpers.tpl` with it; record the new render in `chart/tests/baseline.yaml`. Write an ADR with `flai adr new`: the chart lives in this repository under `chart/`, superseding ADR-0104's `authstar-chart` repository in that part; signet is a prerequisite the chart never installs, or what TH-0126 answers instead; and whether an upgrade from a release installed as `authstar-chart` is supported. Point `chart/README.md` and `design/system/overview.md`'s chart row at it, and drop their claims of a separate repository. It waits for the global values, since the ADR and README describe them, and because `_helpers.tpl` and the baseline change in both.

## Done when

- `flai test chart/Chart.yaml` passes, and `helm lint chart` passes
- The ADR is accepted in `design/adrs/` and indexed in `design/adrs/README.md`, and neither `chart/README.md` nor `chart/Chart.yaml` names `authstar-chart` as a repository

## Notes

`flai adr new` names the ADR's file; widen this task's touches with it when it is written.
