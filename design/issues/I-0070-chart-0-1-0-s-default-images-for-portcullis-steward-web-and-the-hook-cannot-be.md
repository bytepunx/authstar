---
id: I-0070
title: Chart 0.1.0's default images for portcullis, steward, web, and the hook cannot be pulled from Docker Hub, so the published chart does not install
class: defect
status: closed
count: 1
cost: 30m
first_reported: 2026-12-03T22:31:01Z
last_reported: 2026-12-03T22:31:01Z
updated: 2026-12-07T22:47:43Z
---

# I-0070 Chart 0.1.0's default images for portcullis, steward, web, and the hook cannot be pulled from Docker Hub, so the published chart does not install

## Description
Chart 0.1.0's default images for portcullis, steward, web, and the hook cannot be pulled from Docker Hub, so the published chart does not install

## Instances

### 2026-12-03T22:31:01Z
Story: S-0073.
Writing docs/operators/install.md (T-0318), an anonymous registry check of chart 0.1.0's default imageTags on 2026-12-03 answered 404 for docker.io/bytepunx/authstar-portcullis:v0.4.0, authstar-steward:v0.1.2, and authstar-web:v0.1.0, and 401 for authstar-chart-hook:v0.1.0; the other five images were there. The guide tells the operator to pin the first chart release after 0.1.0. design/system/release.md notes the newest component tags predate release-images.yml and must be published with gh workflow run release-images.yml before a chart release.

## Remediation

Story S-0088 remediates this issue, created from it at 2026-12-05T20:09:35Z.
Closed 2026-12-07T22:47:43Z: Fixed by S-0088. Cause: chart/v0.1.0's guard, aggregate-manifest.mjs --require-images, skipped every service for its empty signet namespace before reading its image, never read the hook's image, and read with the workflow's Docker Hub login. It also packaged while the release's image builds ran. Fix: the guard reads all nine default images anonymously before any skip and names each unreadable one (T-0381, scripts/aggregate-manifest.test.sh). chart-package.sh waits CHART_PACKAGE_IMAGE_WAIT seconds, 1200 in release-chart.yml (T-0384). The hook's repository is public (200 anonymously, 2026-12-07). portcullis/v0.4.0, steward/v0.1.2, and web/v0.1.0 predate release-images.yml, so its dispatch now takes a tag input (T-0385, TH-0181). They are published after acceptance with gh workflow run release-images.yml -f tag=<tag>; until then the guard fails a chart release naming them, as it did against Docker Hub on 2026-12-07.
