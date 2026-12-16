---
id: T-0517
type: task
nature: feature
title: scripts/run-in-image.sh runs a project's command in a pinned Docker image with a cache volume, tested in the scripts tier
status: done
parent: S-0127
owner: bytepunx
created: 2026-12-16T05:57:20Z
updated: 2026-12-16T06:59:24Z
transitions:
  - to: ready
    at: 2026-12-16T06:53:00Z
    by: agent-S-0127
  - to: in-progress
    at: 2026-12-16T06:53:00Z
    by: agent-S-0127
  - to: done
    at: 2026-12-16T06:59:24Z
    by: agent-S-0127
stream: S-0127
tags: [scripts, testing, docker]
touches: [scripts/run-in-image.sh, scripts/run-in-image.test.sh, scripts/test.sh, scripts/README.md, system-flow.yaml]
usage:
  source: log
  seconds: 384
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 38
      output: 11516
      cache_read: 3150160
      cache_write: 47652
      cost: 1.1773
---
# T-0517 scripts/run-in-image.sh runs a project's command in a pinned Docker image with a cache volume, tested in the scripts tier

## Work

Write `scripts/run-in-image.sh <image> <project-dir> <command...>`, POSIX `sh` under `set -eu`. It runs the command with `docker run --rm` in the given image, the repository mounted and the working directory set to the project, as the host's user so that files it writes are not root's, and a named cache volume per image for the toolchain's package cache, so a second run downloads nothing. It refuses an image given without a tag or digest, so every tier pins its toolchain. With no Docker, it fails naming what is missing, as `tooling.md` asks.

Test it in `scripts/run-in-image.test.sh` with a stub `docker` on `PATH` that records its arguments: the mount, the working directory, the user, the cache volume, the refusal of an untagged image, and the exit code passed through. Run the test from `scripts/test.sh`'s `scripts` branch, add both files to the `scripts` tier's paths in `system-flow.yaml`, and list the script in `scripts/README.md`.

This task waits for none: nothing in the story comes before it.

## Done when

- The test passes in the `scripts` tier, and `flai test scripts/run-in-image.sh` runs it.
- `scripts/run-in-image.sh node:24-alpine clients/typescript node --version` prints a version on this host.

## Notes
