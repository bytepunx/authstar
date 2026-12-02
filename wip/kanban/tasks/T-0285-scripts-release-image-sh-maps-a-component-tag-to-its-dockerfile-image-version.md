---
id: T-0285
type: task
nature: feature
title: scripts/release-image.sh maps a component tag to its Dockerfile, image, version, and platforms, with its test in the scripts tier
status: done
parent: S-0065
owner: bytepunx
created: 2026-11-29T13:44:54Z
updated: 2026-12-02T18:56:49Z
transitions:
  - to: ready
    at: 2026-12-02T18:55:42Z
    by: agent-S-0065
  - to: in-progress
    at: 2026-12-02T18:55:42Z
    by: agent-S-0065
  - to: done
    at: 2026-12-02T18:56:49Z
    by: agent-S-0065
stream: S-0065
tags: [ci]
touches: [scripts/release-image.sh, scripts/release-image.test.sh, scripts/test.sh, system-flow.yaml, scripts/README.md]
usage:
  source: log
  seconds: 67
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 22
      output: 159
      cache_read: 1329779
      cache_write: 17419
      cost: 0.5245
---
# T-0285 scripts/release-image.sh maps a component tag to its Dockerfile, image, version, and platforms, with its test in the scripts tier

## Work

Write `scripts/release-image.sh <tag>`, POSIX `sh` under `set -eu`, which prints, for a tag `<name>/vX.Y.Z` naming one of the eight services or `hook`, the component, its Dockerfile and build context (`chart/hook` for the hook), the image name on the registry TH-0126 settles (recommended `ghcr.io/bytepunx/authstar-<name>`, `authstar-chart-hook` for the hook), the version, and the platforms `ci.yml` uses (portcullis `linux/amd64` alone). For any other component it prints nothing and exits 0; for a malformed tag it exits non-zero naming it. Write `scripts/release-image.test.sh` and run it from the `scripts` tier: `scripts/test.sh` and the tier's `paths` in `system-flow.yaml` (with `flai manifest set`). Add its row to `scripts/README.md`. It waits for nothing: the workflow and the design document read what it decides.

## Done when

- `scripts/release-image.test.sh` passes under `flai test scripts/release-image.sh`, covering every service, the hook, an ignored component, and a malformed tag
- `scripts/README.md` lists the script

## Notes
