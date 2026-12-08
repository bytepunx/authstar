---
id: D-0157
title: "S-0088: dispatching release-images.yml --ref on the three old tags cannot work; how should their images be published: 1"
kind: answer
sources: [TH-0181, S-0088, I-0070, TH-0157]
topics: [release, chart, helm, code, all]
paths: [chart/tools/aggregate-manifest.mjs, scripts/aggregate-manifest.test.sh, scripts/test.sh, system-flow.yaml, chart/README.md, scripts/chart-package.sh, scripts/chart-package.test.sh, ".github/workflows/release-chart.yml", ".github/workflows/release-images.yml", scripts/release-image.sh, design/system/release.md, docs/operators/install.md]
date: 2026-12-07
status: absorbed
absorbed_by: design/system/release.md
asked_again: []
cited: []
---

# D-0157 S-0088: dispatching release-images.yml --ref on the three old tags cannot work; how should their images be published: 1

The operator, bytepunx, answered TH-0181 at 2026-12-07T22:46:14Z with option 1: `release-images.yml`'s `workflow_dispatch` takes a `tag` input, so any release tag can be published, including one older than the workflow.

What was asked: S-0088's T-0385 planned to dispatch `release-images.yml --ref <tag>` for `portcullis/v0.4.0`, `steward/v0.1.2`, and `web/v0.1.0`. Those tags point at commits that predate the workflow, and a dispatch runs the workflow file as it is at its ref, so there was nothing to run.

The answer, as S-0088 built it: dispatch on `main` with the tag as input, `gh workflow run release-images.yml -f tag=<component>/vX.Y.Z`. The run maps the tag with main's `scripts/release-image.sh` and builds the tag's own source. The three old tags' images are published that way after S-0088's acceptance.

S-0088 also fixed I-0070, chart 0.1.0's uninstallable default images. Cause: the guard, `aggregate-manifest.mjs --require-images`, skipped each service with an empty signet namespace before reading its image, never read the hook's image, read with the workflow's Docker Hub login, and ran while the release's image builds were still running. Fix: the guard reads all nine default images anonymously before any skip and names every unreadable one. `chart-package.sh` retries for up to `CHART_PACKAGE_IMAGE_WAIT` seconds, 1200 in `release-chart.yml`. On TH-0157 the operator made `docker.io/bytepunx/authstar-chart-hook` public.

Until the three old images are published, a chart release fails naming them.

Sources: TH-0181; TH-0157; S-0088 (`wip/archive/agents/S-0088.md` § Decisions); I-0070. `design/system/release.md` § Images and § Default image tags now state this.
