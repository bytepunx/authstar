---
id: T-0385
type: task
nature: remediation
title: release-images.yml publishes any release tag given as a dispatch input, so the three old tags can be published after acceptance
status: done
parent: S-0088
owner: bytepunx
created: 2026-12-05T20:14:43Z
updated: 2026-12-07T22:47:10Z
transitions:
  - to: ready
    at: 2026-12-07T22:46:47Z
    by: agent-S-0088
  - to: in-progress
    at: 2026-12-07T22:46:47Z
    by: agent-S-0088
  - to: done
    at: 2026-12-07T22:47:10Z
    by: agent-S-0088
stream: S-0088
tags: [chart, release]
touches: [".github/workflows/release-images.yml"]
after: [T-0381]
usage:
  source: log
  seconds: 23
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 7
      output: 1759
      cache_read: 627153
      cache_write: 9243
      cost: 0.2346
---
# T-0385 release-images.yml publishes any release tag given as a dispatch input, so the three old tags can be published after acceptance

## Work

`portcullis/v0.4.0`, `steward/v0.1.2`, and `web/v0.1.0` predate `release-images.yml`, so their images were never pushed. A dispatch with `--ref <tag>` runs the workflow as the tag has it, and these tags have none, so the planned dispatch cannot run (TH-0181). The operator chose option 1 on TH-0181: the dispatch takes the tag as an input.

- `release-images.yml`'s `workflow_dispatch` takes a `tag` input. Given one, the run maps it with the dispatched ref's `scripts/release-image.sh` and builds from the tag's own source, checked out beside it. With none, it publishes the ref it was dispatched on, as before.
- The concurrency group follows the tag, so two dispatches of one tag do not run at once.
- The three images are published after acceptance, when this reaches main: `gh workflow run release-images.yml -f tag=portcullis/v0.4.0`, and the same for `steward/v0.1.2` and `web/v0.1.0`. Until then the guard of T-0381 fails the next chart release, naming them.

Waits for T-0381: its anonymous check is what confirmed which images are missing.

## Done when

- `release-images.yml` parses, and a dispatch with `tag` builds that tag's source under that tag's version.
- The guard run against Docker Hub names exactly the three unpublished images, and reads the other six anonymously.

## Notes

2026-12-07: `scripts/chart-package.sh 0.0.0-s0088` with scratch crane v0.20.2 and yq v4.44.3 stamped chronicle v0.0.3, herald v0.0.6, keep v0.0.12, lookout v0.0.4, portcullis v0.4.0, steward v0.1.2, tower v0.0.10, web v0.1.0, and hook v0.1.0. It failed, naming portcullis:v0.4.0, steward:v0.1.2, and web:v0.1.0 (MANIFEST_UNKNOWN), and read the other six anonymously.
