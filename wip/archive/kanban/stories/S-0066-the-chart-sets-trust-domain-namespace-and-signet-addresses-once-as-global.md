---
id: S-0066
type: story
nature: improvement
title: The chart sets trust domain, namespace, and signet addresses once as global values, and Chart.yaml names this repository
status: done
parent: E-0007
owner: bytepunx
created: 2026-11-29T13:38:53Z
updated: 2026-12-03T20:59:05Z
transitions:
  - to: ready
    at: 2026-12-02T19:09:01Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-02T19:09:06Z
    by: agent-S-0066
  - to: review
    at: 2026-12-02T19:16:39Z
    by: agent-S-0066
  - to: in-progress
    at: 2026-12-03T20:49:40Z
    by: flai
  - to: review
    at: 2026-12-03T20:51:01Z
    by: agent-S-0066
  - to: done
    at: 2026-12-03T20:59:05Z
    by: bytepunx
tags: [chart]
topics: [release, signet, helm]
touches: [chart/values.yaml, chart/templates/_helpers.tpl, chart/templates/chronicle/deployment.yaml, chart/templates/herald/deployment.yaml, chart/templates/keep/deployment.yaml, chart/templates/lookout/deployment.yaml, chart/templates/portcullis/deployment.yaml, chart/templates/steward/deployment.yaml, chart/templates/tower/deployment.yaml, chart/templates/web/deployment.yaml, chart/templates/hook-configmap.yaml, chart/templates/hook-job.yaml, chart/Chart.yaml, chart/README.md, chart/tests/render.test.sh, chart/tests/baseline.yaml, system-flow.yaml, design/adrs, design/adrs/README.md, design/system/overview.md, chart/templates/hook-secret.yaml, design/tech/README.md, design/tech/helm.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 550
  priced_by: harness
  turns:
    - day: 2026-12-02
      ceremony: 2
      work: 33
    - day: 2026-12-03
      work: 15
  models:
    - model: claude-opus-5-5
      input: 178
      output: 51565
      cache_read: 14451066
      cache_write: 485266
      cost: 7.6242
  strategic:
    - kind: orchestrator
      seconds: 155
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 98
          output: 669
          cache_read: 2800818
          cache_write: 360958
          cost: 3.3607
cost_of_delay:
  value: 62.07
  by: planner-E-0007
  at: 2026-11-29T13:42:49Z
forecast:
  duration: 1h30m
  delivery: 2026-12-02T22:58:00Z
  basis: "Its own forecast of 1h30m; 1st in the pull order with an in-progress limit of 2, behind S-0065."
  by: flai
  at: 2026-12-02T19:02:51Z
finalized:
  by: bytepunx
  at: 2026-12-02T18:53:52Z
---
# S-0066 The chart sets trust domain, namespace, and signet addresses once as global values, and Chart.yaml names this repository

## Goal

An operator sets the SPIFFE trust domain, the signet namespace, and signet's workload and admin addresses once, under `global`, and every service and the hook take them from there. Today `chart/values.yaml` repeats `signet.addr`, `signet.trustDomain: bytepunx.com`, and `signet.namespace: authstar-platform` in all eight service subtrees, and `Chart.yaml` names `bytepunx/authstar-chart`, a repository that does not hold the chart.

## Acceptance criteria
- [x] `chart/values.yaml` has a `global` block holding `trustDomain`, `signet.namespace`, `signet.addr`, and `signet.adminAddr`, and no service subtree repeats them; a service subtree may still override one, and the override wins
- [x] Every Deployment and the hook's ConfigMap and Job render the same values they render today from the old per-service keys, shown by `helm template` of the chart with the old values and the new ones giving the same manifests but for the moved keys
- [x] `helm template` fails with a message naming the key when `global.trustDomain` or `global.signet.addr` is empty
- [x] `chart/Chart.yaml` names `authstar` as the chart, and `https://github.com/bytepunx/authstar` as its home and source
- [x] An ADR records that the chart lives in this repository under `chart/`, superseding ADR-0104's `authstar-chart` repository, and how signet relates to the chart as TH-0126 answers it (recommended: a named prerequisite, never a dependency); `chart/README.md` and `design/system/overview.md` follow it
- [x] `chart/tests/render.test.sh`, run by a new `chart` test tier in `system-flow.yaml`, renders the chart and checks the criteria above

## Tasks
- T-0288 chart/tests/render.test.sh renders the chart against a recorded baseline, and a chart test tier runs it
- T-0289 The trust domain, signet namespace, and signet addresses move to global values that every Deployment and the hook read, with a service override
- T-0290 Chart.yaml names the chart authstar in this repository, and an ADR records where the chart lives and how signet relates to it

## Notes

- The chart's defaults (`bytepunx.com`, `authstar-platform`) are bytepunx/deploy's live values; the harness uses `authstar.cluster.local` and `authstar` (`integration/kluster.yaml`). The defaults stay as they are; the guide (E-0007) says which to set.
- Renaming the chart from `authstar-chart` to `authstar` changes the label `app.kubernetes.io/name` the hook's resources carry: say in the ADR whether an upgrade from a release installed under the old name is supported.

### Planning

Touches, each a file but one:

| Touch | Source | Why |
|-------|--------|-----|
| `chart/values.yaml`, `chart/templates/_helpers.tpl` | design (criterion 1) | The `global` block and a helper that resolves a service's value over the global one |
| `chart/templates/<service>/deployment.yaml`, eight files | layout | Each reads `signet.*` from its own subtree today |
| `chart/templates/hook-configmap.yaml`, `chart/templates/hook-job.yaml` | layout | The hook reads the signet addresses and namespace |
| `chart/Chart.yaml` | design (criterion 4) | Name, home, sources |
| `chart/README.md`, `design/system/overview.md` | design (criterion 5) | Follow the new ADR; the overview's chart row links ADR-0104 |
| `chart/tests/render.test.sh` | layout (criterion 6) | New render test; S-0068 extends it |
| `system-flow.yaml` | layout (criterion 6) | The new `chart` tier, `helm`-based, with its paths |
| `design/adrs`, `design/adrs/README.md` | design (criterion 5) | The new ADR and its index row |

`design/adrs` stays a folder touch: the ADR's number and file name are given when `flai adr new` writes it, so no task can name it now. The folder is in `claims.shared`, so it holds no other story. `flai touches suggest` lists broad co-changes (`scripts/README.md`, docs indexes, and the chart's old `chart/.github/workflows/manifest.yml`, which no longer exists); none is changed here. `chart/tools/aggregate-manifest.mjs` is left out: it reads the image keys, which do not move. No `after`: the story reads no other open story's output; S-0068, S-0069, S-0071, and S-0073 read its `global` values.

Forecast: `flai forecast` gave 45m (111 s per unit of size over 6 done improvement stories, size 24). Raised to 1h30m: criterion 2 needs a before-and-after render of all eight services and the hook, the new tier needs `helm` wired into `scripts/test.sh`'s conventions, and the ADR supersedes part of an accepted one. Delivery 2026-11-29T20:36:00Z is flai's, moved by the 45m added.

Cost of delay: `flai cod` gives 62.07 USD a week, this story's share (1h30m of 14h30m) of E-0007's 600 USD a week from the operator's 4h-a-week input. It stands: four stories of the epic build on its globals.
- 2026-12-03T20:49:40Z: moved to in-progress: rebase and resolve job S-0066-20261203T204940Z: the rebase of story/S-0066 onto main stopped on conflicts in chart/README.md, design/adrs/README.md, design/tech/README.md, design/tech/helm.md, which flai aborted, so the branch is as it was; its agent settles it in the worktree and syncs it with flai stream sync S-0066

### Removals kept

- `chart/README.md`, kept by bytepunx at 2026-12-03T20:59:05Z: edits
