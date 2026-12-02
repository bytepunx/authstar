---
id: T-0293
type: task
nature: feature
title: ".github/workflows/release-chart.yml packages and pushes the chart on its release tag, proven against a local OCI registry"
status: backlog
parent: S-0067
owner: bytepunx
created: 2026-11-29T13:46:15Z
updated: 2026-11-29T13:46:15Z
transitions: []
stream: S-0067
tags: [chart]
touches: [".github/workflows/release-chart.yml"]
after: [T-0292]
---
# T-0293 .github/workflows/release-chart.yml packages and pushes the chart on its release tag, proven against a local OCI registry

## Work

Write `.github/workflows/release-chart.yml`, on a push of the chart's release tag as TH-0126 settles it (recommended `chart/v*`; `hook/v*` otherwise), with full history and tags fetched: run `scripts/chart-package.sh` with the tag's version, `helm registry login` with the workflow's token, and `helm push` the package to `oci://<registry>/charts`, as signet's `release-server.yml` does. Prove the push and pull here against a local registry (`registry:2` in Docker): package, `helm push`, `helm pull --version`, and `helm template` of the pulled chart naming only released tags. It waits for the package script, which it runs; it can run beside the documentation task.

## Done when

- The workflow passes `actionlint`
- The local push, pull, and render round is recorded in this task's Notes with its commands and output, and what needs the forge is named

## Notes
