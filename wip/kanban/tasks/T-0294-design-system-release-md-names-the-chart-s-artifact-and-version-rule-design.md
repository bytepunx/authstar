---
id: T-0294
type: task
nature: feature
title: design/system/release.md names the chart's artifact and version rule, design/tech/helm.md records Helm, and chart/README.md installs from the registry
status: backlog
parent: S-0067
owner: bytepunx
created: 2026-11-29T13:46:19Z
updated: 2026-11-29T13:46:19Z
transitions: []
stream: S-0067
tags: [chart]
touches: [design/system/release.md, design/tech/helm.md, design/tech/README.md, chart/README.md]
after: [T-0292]
---
# T-0294 design/system/release.md names the chart's artifact and version rule, design/tech/helm.md records Helm, and chart/README.md installs from the registry

## Work

Fill `design/system/release.md`'s chart heading: the artifact's OCI address, the tag that publishes it, its version, and how `scripts/chart-package.sh` chooses each default image tag. Write `design/tech/helm.md` (front matter, the version in use here, `v3.20.0` on this host, and where: the chart, its render tests, the release workflow, and soon the harness) and index it in `design/tech/README.md`. In `chart/README.md`, replace the lines calling publishing out of scope with the `helm install` of a pinned version from the registry. It waits for the package script whose rule it describes; it can run beside the workflow task.

## Done when

- The three documents and the README agree with `scripts/chart-package.sh` and the workflow's trigger
- The markdown lint passes on each

## Notes
