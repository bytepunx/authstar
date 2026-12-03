---
id: D-0119
title: "E-0007: three decisions before the release stories finalize (signet dependency, registry, chart version): I would rather push things to Docker Hub, *not* github when it comes to docker images"
kind: answer
sources: [TH-0126, TH-0131, S-0065, S-0067]
topics: [release, ci, chart, helm, signet, all]
paths: [".github/workflows/release-chart.yml", chart/Chart.yaml, chart/values.yaml, design/system/release.md, system-flow.yaml, scripts/release-image.sh]
date: 2026-12-02
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0119 E-0007: three decisions before the release stories finalize (signet dependency, registry, chart version): I would rather push things to Docker Hub, *not* github when it comes to docker images

The authstar chart publishes to GitHub's registry, `oci://ghcr.io/bytepunx/charts/authstar`, on its own `chart/vX.Y.Z` tag. Component images do not: they publish to Docker Hub (D-0118). This settles TH-0126 item 2 for S-0067, which left the chart's registry and release tag to that thread.

The planner of E-0007 asked on TH-0126 for three inputs: whether signet is a prerequisite or a chart dependency, the registry for images and the chart, and how the chart gets its own version. The operator, alex, answered at 2026-12-02T20:14:37Z with the planner's recommendations:

```text
1. Signet is a named prerequisite, installed first at a pinned version; the chart declares no dependency on it.
2. Images go to ghcr.io/bytepunx/authstar-<svc>:vX.Y.Z and the chart to oci://ghcr.io/bytepunx/charts/authstar, public, pushed with the workflow's GITHUB_TOKEN.
3. The chart is its own sub-project at chart/, tagged chart/vX.Y.Z by flai release --pending.
```

On TH-0131 at 20:31 the operator moved the images to Docker Hub, and S-0065's agent noted on TH-0126 that item 2 then had two answers that disagreed for the chart. The operator, bytepunx, settled it on TH-0126 at 2026-12-02T21:13:59Z:

```text
I would rather push things to Docker Hub, *not* github when it comes to docker images. Charts can be publish to github, but the docker images should go to Docker Hub using the org credentials in the bytepunx github org
```

So item 2 stands for the chart alone: public, at `oci://ghcr.io/bytepunx/charts/authstar`, pushed with the workflow's `GITHUB_TOKEN`, as signet's `release-server.yml` pushes its chart. Item 3 stands too: a `chart` sub-project at `chart/` whose `chart/vX.Y.Z` tag publishes the chart, which `design/system/release.md` already reserves (`chart/v*` publishes no image). The manifest has no `chart` sub-project yet, only `chart/hook`; adding one is the operator's or the orchestrator's under `edit_subprojects`. Item 1 is what ADR-0104 already says: the chart does not install or manage signet.

Source: TH-0126, TH-0131, S-0065 (`wip/archive/agents/S-0065.md` § Decisions), S-0067.
