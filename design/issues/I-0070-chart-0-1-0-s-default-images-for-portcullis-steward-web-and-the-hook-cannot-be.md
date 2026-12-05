---
id: I-0070
title: Chart 0.1.0's default images for portcullis, steward, web, and the hook cannot be pulled from Docker Hub, so the published chart does not install
class: defect
status: open
count: 1
cost: 30m
first_reported: 2026-12-03T22:31:01Z
last_reported: 2026-12-03T22:31:01Z
updated: 2026-12-05T20:09:35Z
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
