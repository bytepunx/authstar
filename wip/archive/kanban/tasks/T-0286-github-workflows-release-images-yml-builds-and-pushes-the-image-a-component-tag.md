---
id: T-0286
type: task
nature: feature
title: ".github/workflows/release-images.yml builds and pushes the image a component tag names, proven with act or a dry run"
status: done
parent: S-0065
owner: bytepunx
created: 2026-11-29T13:45:03Z
updated: 2026-12-02T18:58:33Z
transitions:
  - to: ready
    at: 2026-12-02T18:56:58Z
    by: agent-S-0065
  - to: in-progress
    at: 2026-12-02T18:56:58Z
    by: agent-S-0065
  - to: done
    at: 2026-12-02T18:58:33Z
    by: agent-S-0065
stream: S-0065
tags: [ci]
touches: [".github/workflows/release-images.yml", ".github/workflows/ci.yml"]
after: [T-0285]
usage:
  source: log
  seconds: 95
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 8
      output: 1348
      cache_read: 684863
      cache_write: 7030
      cost: 0.2202
---
# T-0286 .github/workflows/release-images.yml builds and pushes the image a component tag names, proven with act or a dry run

## Work

Write `.github/workflows/release-images.yml`, on a push of tags matching `*/v*`, in signet's `release-server.yml` shape: run `scripts/release-image.sh "$GITHUB_REF_NAME"`, end green when it prints nothing, and otherwise log in to the registry, set up QEMU and Buildx, and `docker/build-push-action` the Dockerfile and context it names, on its platforms, tagged with its version alone. Give the job `packages: write` when the registry is ghcr. Prove it here with `act` for a service tag, the hook tag, and an ignored tag, or, where `act` cannot run, with the script's output for each and `actionlint`. It waits for T-0285, whose output it consumes.

## Done when

- The workflow passes `actionlint` and, for `tower/v0.0.10`, `hook/v0.1.0`, and `integration/v0.1.0`, builds the image or ends green as the story's criteria 1, 2, and 4 say
- What was run, and what could not be run without the forge, is written in this task's Notes

## Notes

- `act` is not installed on the host, and a run under it would need the registry login anyway, so the workflow was proven in parts on 2026-12-02.
- `actionlint` (the `rhysd/actionlint:latest` image, which runs shellcheck on `run:` blocks too) passes on `release-images.yml` and `ci.yml`, exit 0.
- The map step's `run:` block, run with bash `-e` and `GITHUB_OUTPUT` set to a scratch file:
  - `tower/v0.0.10` writes `image=ghcr.io/bytepunx/authstar-tower`, `version=v0.0.10`, `platforms=linux/amd64,linux/arm64`, exit 0.
  - `hook/v0.1.0` writes `image=ghcr.io/bytepunx/authstar-chart-hook`, `context=chart/hook`, exit 0.
  - `integration/v0.1.0` writes nothing and says it publishes no image, exit 0, so every later step is skipped and the run ends green.
  - `tower/v0.1` exits 2 naming the tag, failing the run.
- `docker build -f ./chart/hook/Dockerfile ./chart/hook`, the build step's file and context for `hook/v0.1.0`, builds, exit 0. The services' Dockerfiles and contexts are those `ci.yml` and `scripts/kluster-build.sh` already build.
- Not run without the forge: the ghcr login with `GITHUB_TOKEN`, the multi-platform push, and a re-run of a real tag. The operator's next publish is the first real run.
