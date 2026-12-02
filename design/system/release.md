---
title: Release artifacts
updated: 2026-12-02
status: active
topics: [release, ci]
---

# Release artifacts

What a component release tag publishes, under which name and version. `flai release --pending` tags each component it releases `<name>/vX.Y.Z` (`design/conventions/git.md`); pushing that tag runs [`release-images.yml`](../../.github/workflows/release-images.yml), which asks [`scripts/release-image.sh`](../../scripts/release-image.sh) what the tag publishes. The script is the source of truth; this table describes it.

## Images

Every image is pushed to Docker Hub, `docker.io/bytepunx`, with the organisation's `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` secrets, as `ci.yml` pushes, tagged with the release tag's version and nothing else: `tower/v0.2.0` publishes `docker.io/bytepunx/authstar-tower:v0.2.0`. Nothing is published to ghcr.io (TH-0131). These are the repositories `chart/values.yaml` already pulls, `bytepunx/authstar-<name>` with its `dockerhub-credentials` pull secret.

| Tag | Image | Dockerfile and context | Platforms |
|-----|-------|------------------------|-----------|
| `chronicle/vX.Y.Z` | `docker.io/bytepunx/authstar-chronicle:vX.Y.Z` | `chronicle/` | `linux/amd64`, `linux/arm64` |
| `herald/vX.Y.Z` | `docker.io/bytepunx/authstar-herald:vX.Y.Z` | `herald/` | `linux/amd64`, `linux/arm64` |
| `keep/vX.Y.Z` | `docker.io/bytepunx/authstar-keep:vX.Y.Z` | `keep/` | `linux/amd64`, `linux/arm64` |
| `lookout/vX.Y.Z` | `docker.io/bytepunx/authstar-lookout:vX.Y.Z` | `lookout/` | `linux/amd64`, `linux/arm64` |
| `portcullis/vX.Y.Z` | `docker.io/bytepunx/authstar-portcullis:vX.Y.Z` | `portcullis/` | `linux/amd64` alone: its emulated arm64 build is too slow for a hosted runner |
| `steward/vX.Y.Z` | `docker.io/bytepunx/authstar-steward:vX.Y.Z` | `steward/` | `linux/amd64`, `linux/arm64` |
| `tower/vX.Y.Z` | `docker.io/bytepunx/authstar-tower:vX.Y.Z` | `tower/` | `linux/amd64`, `linux/arm64` |
| `web/vX.Y.Z` | `docker.io/bytepunx/authstar-web:vX.Y.Z` | `web/` | `linux/amd64`, `linux/arm64` |
| `hook/vX.Y.Z` | `docker.io/bytepunx/authstar-chart-hook:vX.Y.Z` | `chart/hook/` | `linux/amd64`, `linux/arm64` |

A version may carry a semver pre-release suffix (`v1.0.0-rc.1`). A tag of one of these components whose version is not `vX.Y.Z` fails the workflow, naming the tag.

A tag of any other component publishes no image, and the workflow ends green: `integration/v*` and `typescript/v*` (the npm packages publish from their own workflows, such as `core-v*` from `publish-core.yml`), and `chart/v*`, whose artifact is the chart below.

Re-running the workflow for a tag, or dispatching it with `--ref <tag>`, builds and pushes that tag's image again under the same version, and changes no other tag.

## Images on main

`ci.yml` still pushes `docker.io/bytepunx/authstar-<service>:latest` and `:sha-<commit>`, to the same repositories, for each service a push to `main` changed. The static harness and kluster's `authstar` profile pull those; they are not release artifacts, and a consumer pins a versioned image above instead.

## Chart

No chart artifact is published yet: the chart under `chart/` is installed from the checkout. The `hook/v*` image above is the one its provisioning hook runs.
