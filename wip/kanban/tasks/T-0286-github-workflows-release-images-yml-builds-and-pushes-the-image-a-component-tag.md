---
id: T-0286
type: task
nature: feature
title: ".github/workflows/release-images.yml builds and pushes the image a component tag names, proven with act or a dry run"
status: backlog
parent: S-0065
owner: bytepunx
created: 2026-11-29T13:45:03Z
updated: 2026-11-29T13:45:03Z
transitions: []
stream: S-0065
tags: [ci]
touches: [".github/workflows/release-images.yml"]
after: [T-0285]
---
# T-0286 .github/workflows/release-images.yml builds and pushes the image a component tag names, proven with act or a dry run

## Work

Write `.github/workflows/release-images.yml`, on a push of tags matching `*/v*`, in signet's `release-server.yml` shape: run `scripts/release-image.sh "$GITHUB_REF_NAME"`, end green when it prints nothing, and otherwise log in to the registry, set up QEMU and Buildx, and `docker/build-push-action` the Dockerfile and context it names, on its platforms, tagged with its version alone. Give the job `packages: write` when the registry is ghcr. Prove it here with `act` for a service tag, the hook tag, and an ignored tag, or, where `act` cannot run, with the script's output for each and `actionlint`. It waits for T-0285, whose output it consumes.

## Done when

- The workflow passes `actionlint` and, for `tower/v0.0.10`, `hook/v0.1.0`, and `integration/v0.1.0`, builds the image or ends green as the story's criteria 1, 2, and 4 say
- What was run, and what could not be run without the forge, is written in this task's Notes

## Notes
