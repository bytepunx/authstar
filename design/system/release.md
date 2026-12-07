---
title: Release artifacts
updated: 2026-12-07
status: active
topics: [release, ci, helm]
---

# Release artifacts

What a component release tag publishes, under which name and version: an image for each service and the hook, and the Helm chart for `chart/v*`. `flai release --pending` tags each component it releases `<name>/vX.Y.Z` (`design/conventions/git.md`); pushing that tag runs [`release-images.yml`](../../.github/workflows/release-images.yml), which asks [`scripts/release-image.sh`](../../scripts/release-image.sh) what the tag publishes. The script is the source of truth; this table describes it.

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

A tag of any other component publishes no image, and the workflow ends green: `integration/v*` and `typescript/v*` (the npm packages publish from their own workflows, such as `core-v*` from `publish-core.yml`), and `chart/v*`, whose artifact is the chart described under [Chart](#chart).

Re-running the workflow for a tag builds and pushes that tag's image again under the same version, and changes no other tag. So does dispatching it on `main` with the tag as its `tag` input, for any tag, including one older than the workflow:

```sh
gh workflow run release-images.yml -f tag=tower/v0.0.9
```

The run maps the tag with `main`'s `scripts/release-image.sh` and builds the tag's own source, checked out beside it. A dispatch with no `tag` publishes the ref it was dispatched on (TH-0181).

## Images on main

`ci.yml` still pushes `docker.io/bytepunx/authstar-<service>:latest` and `:sha-<commit>`, to the same repositories, for each service a push to `main` changed. The static harness and kluster's `authstar` profile pull those; they are not release artifacts, and a consumer pins a versioned image above instead.

## Chart

The chart under `chart/` is its own sub-project, `chart`, so `flai release --pending` tags it `chart/vX.Y.Z`. Pushing that tag runs [`release-chart.yml`](../../.github/workflows/release-chart.yml). The workflow runs [`scripts/chart-package.sh`](../../scripts/chart-package.sh) with the tag's version and pushes the package to Docker Hub with the same `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` secrets as the images. Nothing is published to ghcr.io (TH-0131).

| Tag | Artifact | Chart `version` and `appVersion` |
|-----|----------|----------------------------------|
| `chart/vX.Y.Z` | `oci://registry-1.docker.io/bytepunx/authstar` | `X.Y.Z`, with no `v` |

Docker Hub has no nested repositories, so the chart is `bytepunx/authstar`, beside the `bytepunx/authstar-<name>` images, not `bytepunx/charts/authstar`. A consumer installs a pinned version:

```sh
helm install authstar oci://registry-1.docker.io/bytepunx/authstar --version X.Y.Z -n <namespace>
```

A chart version may carry a semver pre-release suffix (`chart/v1.0.0-rc.1`).

### Default image tags

Each service's and the hook's `image.tag` in `chart/values.yaml` is empty. An empty tag renders the image's entry in `imageTags`, the release tag it defaults to. An `image.tag` set in a consumer's values overrides it.

`scripts/chart-package.sh` stamps `imageTags` in the packaged copy, never in the checkout:

- Each entry takes the newest `<name>/vX.Y.Z` tag reachable from the commit it packages.
- Only final releases count. A pre-release tag, such as `tower/v0.3.0-rc.1`, is never a default.
- A component with no such tag fails the package, naming the component.
- The committed `imageTags` are the newest tags when they were last written. They are what a chart rendered from the checkout pulls.

Before it regenerates `manifest.json`, the package step reads each of the nine default images, the eight services' and the hook's, with no registry credentials, as an operator with no Docker Hub login pulls them (I-0070). It does so with `chart/tools/aggregate-manifest.mjs --require-images`:

- It reads every image before deciding which services `manifest.json` lists, so a service with no `signet.namespace` is still checked.
- An image it cannot read, whether its tag is unpublished or its repository is private, is retried every 15 s for up to `CHART_PACKAGE_IMAGE_WAIT` seconds. `release-chart.yml` sets 1200, since `flai release --pending` pushes the chart's tag with the image tags whose images are still building. The default is 0.
- Once the wait is over, the package fails, naming every image still unreadable.

So every default image must be published, to a public repository, by the time its chart release packages.

`portcullis/v0.4.0`, `steward/v0.1.2`, and `web/v0.1.0` predate `release-images.yml`, and chart 0.1.0 shipped with their images unpublished. They are published by dispatching the workflow with each as its `tag` input, as [Images](#images) shows. Until they are, a chart release fails naming them.
