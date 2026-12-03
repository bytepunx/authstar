---
id: T-0293
type: task
nature: feature
title: ".github/workflows/release-chart.yml packages and pushes the chart on its release tag, proven against a local OCI registry"
status: done
parent: S-0067
owner: bytepunx
created: 2026-11-29T13:46:15Z
updated: 2026-12-02T21:21:44Z
transitions:
  - to: ready
    at: 2026-12-02T21:14:03Z
    by: agent-S-0067
  - to: in-progress
    at: 2026-12-02T21:19:31Z
    by: agent-S-0067
  - to: done
    at: 2026-12-02T21:21:44Z
    by: agent-S-0067
stream: S-0067
tags: [chart]
touches: [".github/workflows/release-chart.yml", system-flow.yaml]
after: [T-0292]
usage:
  source: log
  seconds: 133
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 19
      output: 6152
      cache_read: 1423869
      cache_write: 27222
      cost: 0.6024
---
# T-0293 .github/workflows/release-chart.yml packages and pushes the chart on its release tag, proven against a local OCI registry

## Work

Write `.github/workflows/release-chart.yml`, on a push of the chart's release tag as TH-0126 settles it (recommended `chart/v*`; `hook/v*` otherwise), with full history and tags fetched: run `scripts/chart-package.sh` with the tag's version, `helm registry login` with the workflow's token, and `helm push` the package to `oci://<registry>/charts`, as signet's `release-server.yml` does. Prove the push and pull here against a local registry (`registry:2` in Docker): package, `helm push`, `helm pull --version`, and `helm template` of the pulled chart naming only released tags. It waits for the package script, which it runs; it can run beside the documentation task.

## Done when

- The workflow passes `actionlint`
- The local push, pull, and render round is recorded in this task's Notes with its commands and output, and what needs the forge is named

## Notes

Local round, 2026-12-02, helm v3.20.0, against `registry:2` in Docker on `127.0.0.1:5067`. The package's aggregation step was stubbed (`CHART_PACKAGE_AGGREGATE=true`): the versioned images are not on Docker Hub yet, so the real step, `aggregate-manifest.mjs --require-images`, fails naming `bytepunx/authstar-chronicle:v0.0.2` (shown under T-0292).

```text
$ CHART_PACKAGE_AGGREGATE=true scripts/chart-package.sh 0.2.0 bin/S-0067/oci
chart-package.sh: imageTags.chronicle = v0.0.2 (chronicle/v0.0.2)
... herald v0.0.5, keep v0.0.11, lookout v0.0.3, portcullis v0.4.0, steward v0.1.2, tower v0.0.9, web v0.1.0, hook v0.0.1
Successfully packaged chart and saved it to: .../bin/S-0067/oci/authstar-0.2.0.tgz
$ helm push bin/S-0067/oci/authstar-0.2.0.tgz oci://localhost:5067/bytepunx --plain-http
Pushed: localhost:5067/bytepunx/authstar:0.2.0
Digest: sha256:8e293a9bb469e440e1459474cf6c90f55643e293a459f3a9dd2f204407435285
$ helm pull oci://localhost:5067/bytepunx/authstar --version 0.2.0 --plain-http -d bin/S-0067/pulled
Pulled: localhost:5067/bytepunx/authstar:0.2.0
$ helm show chart bin/S-0067/pulled/authstar-0.2.0.tgz
appVersion: 0.2.0
name: authstar
version: 0.2.0
$ helm template t bin/S-0067/pulled/authstar-0.2.0.tgz | grep -E 'image:|imagePullPolicy'
image: "bytepunx/authstar-chronicle:v0.0.2"    imagePullPolicy: IfNotPresent
image: "bytepunx/authstar-herald:v0.0.5"       imagePullPolicy: IfNotPresent
image: "bytepunx/authstar-keep:v0.0.11"        imagePullPolicy: IfNotPresent
image: "bytepunx/authstar-lookout:v0.0.3"      imagePullPolicy: IfNotPresent
image: "bytepunx/authstar-portcullis:v0.4.0"   imagePullPolicy: IfNotPresent
image: "bytepunx/authstar-steward:v0.1.2"      imagePullPolicy: IfNotPresent
image: "bytepunx/authstar-tower:v0.0.9"        imagePullPolicy: IfNotPresent
image: "bytepunx/authstar-web:v0.1.0"          imagePullPolicy: IfNotPresent
image: "bytepunx/authstar-chart-hook:v0.0.1"   imagePullPolicy: IfNotPresent
$ helm template t bin/S-0067/pulled/authstar-0.2.0.tgz | grep -c -E 'latest|Always'
0
```

The registry container was removed afterwards. `actionlint` v1.7.7, with shellcheck, passes `.github/workflows/release-chart.yml` with no findings.

What needs the forge:

- The real push of a `chart/vX.Y.Z` tag to `oci://registry-1.docker.io/bytepunx`, with the organisation's `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN`.
- Whether Docker Hub creates `bytepunx/authstar` public on its first push. An organisation's default may be private, which would need the pull secret, or the repository set public by hand.
- Each component's newest release tag published as a versioned image, by dispatching `release-images.yml` with `--ref <name>/vX.Y.Z`. Until then the real aggregation, and so the release, fails naming the first missing image.
