---
id: T-0328
type: task
nature: feature
title: Release images publish to Docker Hub, not ghcr, as TH-0131 answers
status: done
parent: S-0065
owner: alex
created: 2026-12-02T20:31:24Z
updated: 2026-12-02T20:32:23Z
transitions:
  - to: ready
    at: 2026-12-02T20:31:28Z
    by: agent-S-0065
  - to: in-progress
    at: 2026-12-02T20:31:28Z
    by: agent-S-0065
  - to: done
    at: 2026-12-02T20:32:23Z
    by: agent-S-0065
stream: S-0065
tags: []
touches: [scripts/release-image.sh, scripts/release-image.test.sh, scripts/README.md, ".github/workflows/release-images.yml", design/system/release.md, design/system/overview.md]
usage:
  source: log
  seconds: 55
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 19
      output: 3409
      cache_read: 1731599
      cache_write: 17773
      cost: 0.5568
---

# T-0328 Release images publish to Docker Hub, not ghcr, as TH-0131 answers

## Work

bytepunx answered on TH-0131: "I do not want docker images published to github, I want them published to Docker Hub. Org-wide secrets exist for docker credentials." Change the registry in `scripts/release-image.sh` from `ghcr.io/bytepunx` to `docker.io/bytepunx`, so the services publish `docker.io/bytepunx/authstar-<name>:vX.Y.Z` and the hook `docker.io/bytepunx/authstar-chart-hook:vX.Y.Z`, the repositories `chart/values.yaml` already names. Change its test to match. In `release-images.yml`, log in to Docker Hub with `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN`, as `ci.yml` does, and drop `packages: write`. Update `scripts/README.md`, `design/system/release.md`, and the overview's Release artifacts row. It waits for nothing: T-0285 to T-0287 are done.

## Done when

- `scripts/release-image.test.sh` passes with every image under `docker.io/bytepunx`
- `release-images.yml` logs in to Docker Hub alone and passes `actionlint`
- No file of the story names ghcr as where images publish

## Notes

- 2026-12-02: `scripts/release-image.test.sh` passes in the `scripts` tier with every image under `docker.io/bytepunx`. Shellcheck is clean, `actionlint` passes on `release-images.yml`, and markdownlint passes on the three docs.
- The workflow logs in to `docker.io` with `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN`, the org-wide secrets `ci.yml` already uses. `packages: write` is gone.
- No push was run: Docker Hub needs the forge's secrets.
