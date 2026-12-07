---
id: D-0157
title: "S-0088: dispatching release-images.yml --ref on the three old tags cannot work; how should their images be published: 1"
kind: answer
sources: [TH-0181]
topics: [release, chart, helm, code, all]
paths: [chart/tools/aggregate-manifest.mjs, scripts/aggregate-manifest.test.sh, scripts/test.sh, system-flow.yaml, chart/README.md, scripts/chart-package.sh, scripts/chart-package.test.sh, ".github/workflows/release-chart.yml", design/system/release.md, docs/operators/install.md, design/issues/I-0070-chart-0-1-0-s-default-images-for-portcullis-steward-web-and-the-hook-cannot-be.md, design/issues/summary.md]
date: 2026-12-07
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0157 S-0088: dispatching release-images.yml --ref on the three old tags cannot work; how should their images be published: 1

The operator, bytepunx, answered TH-0181 at 2026-12-07T22:46:14Z.

What was asked:

```text
T-0385 cannot be done as planned. `portcullis/v0.4.0`, `steward/v0.1.2`, and `web/v0.1.0` point at commits that predate `.github/workflows/release-images.yml`. `gh workflow run release-images.yml --ref <tag>` runs the workflow file as it is at that ref, so on these tags there is no workflow to run. design/system/release.md § Default image tags gives the same advice, and it is wrong for these tags.
```

The answer:

```text
1
```

Source: TH-0181.
