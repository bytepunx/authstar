---
id: D-0119
title: "E-0007: three decisions before the release stories finalize (signet dependency, registry, chart version): I would rather push things to Docker Hub, *not* github when it comes to docker images"
kind: answer
sources: [TH-0126, TH-0131, S-0065, S-0067]
topics: [release, ci, chart, helm, signet, all]
paths: [".github/workflows/release-chart.yml", chart/Chart.yaml, chart/values.yaml, design/system/release.md, system-flow.yaml, scripts/release-image.sh, scripts/chart-package.sh]
date: 2026-12-02
status: absorbed
absorbed_by: "design/system/release.md#chart"
asked_again: []
cited: [S-0073]
---

# D-0119 E-0007: three decisions before the release stories finalize (signet dependency, registry, chart version): I would rather push things to Docker Hub, *not* github when it comes to docker images

The authstar chart publishes to Docker Hub, `oci://registry-1.docker.io/bytepunx/authstar`, on its own `chart/vX.Y.Z` tag, beside the component images (D-0118). Nothing goes to ghcr.io. Signet is a named prerequisite, not a chart dependency.

The planner of E-0007 asked on TH-0126 for three inputs: whether signet is a prerequisite or a chart dependency, the registry for images and the chart, and how the chart gets its own version. The operator, alex, answered at 2026-12-02T20:14:37Z with the planner's recommendations:

```text
1. Signet is a named prerequisite, installed first at a pinned version; the chart declares no dependency on it.
2. Images go to ghcr.io/bytepunx/authstar-<svc>:vX.Y.Z and the chart to oci://ghcr.io/bytepunx/charts/authstar, public, pushed with the workflow's GITHUB_TOKEN.
3. The chart is its own sub-project at chart/, tagged chart/vX.Y.Z by flai release --pending.
```

On TH-0131 at 20:31 the operator moved the images to Docker Hub (D-0118). On TH-0126 at 2026-12-02T21:13:59Z the operator, bytepunx, added:

```text
I would rather push things to Docker Hub, *not* github when it comes to docker images. Charts can be publish to github, but the docker images should go to Docker Hub using the org credentials in the bytepunx github org
```

That answer allows the chart on GitHub; it does not require it. S-0067 pushed the chart to Docker Hub instead. Its narrative records under Decisions: "The chart is pushed to Docker Hub, `oci://registry-1.docker.io/bytepunx`, giving `bytepunx/authstar`, not to ghcr.io ... Docker Hub has no nested repositories, so the address is not `.../charts/authstar`. The registry is one variable in the workflow." It renamed the chart `authstar` in `chart/Chart.yaml`, so the package is `authstar-X.Y.Z.tgz`. The operator accepted S-0067 on 2026-12-03, and `design/system/release.md` § Chart now states the Docker Hub address, with the same `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` organisation secrets as the images.

Item 3 stands: `chart/` is the `chart` sub-project, and `chart/vX.Y.Z` runs `.github/workflows/release-chart.yml`. Item 1 is what ADR-0104 says: the chart does not install or manage signet.

Source: TH-0126, TH-0131, S-0065 (`wip/archive/agents/S-0065.md` § Decisions), S-0067 (`wip/archive/agents/S-0067.md` § Decisions).
