---
id: T-0497
type: task
nature: remediation
title: "kluster-build.sh retries a build that fails on \"cannot allocate memory\", with a fake-docker case that reproduces I-0097"
status: done
parent: S-0119
owner: bytepunx
created: 2026-12-16T02:49:23Z
updated: 2026-12-17T09:51:17Z
transitions:
  - to: ready
    at: 2026-12-17T09:48:37Z
    by: agent-S-0119
  - to: in-progress
    at: 2026-12-17T09:48:38Z
    by: agent-S-0119
  - to: done
    at: 2026-12-17T09:51:17Z
    by: agent-S-0119
stream: S-0119
tags: [kluster]
touches: [scripts/kluster-build.sh, scripts/test-kluster-build.sh, scripts/README.md, integration/README.md]
usage:
  source: log
  seconds: 159
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 29
      output: 3306
      cache_read: 1804877
      cache_write: 36495
      cost: 0.705
  strategic:
    - kind: orchestrator
      seconds: 7
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 1
          output: 11
          cache_read: 32654
          cache_write: 743
          cost: 0.0359
---
# T-0497 kluster-build.sh retries a build that fails on "cannot allocate memory", with a fake-docker case that reproduces I-0097

## Work

- Add `cannot allocate memory` to the `transient` pattern in `scripts/kluster-build.sh`, and say in its comments that a host short of memory, as in I-0097, is retried as a transient registry failure is. Keep `KLUSTER_BUILD_ATTEMPTS` and `KLUSTER_BUILD_RETRY_DELAY` and their defaults.
- Reword the retry messages, which say "transient registry failure", so they stay true for a host failure.
- Add a fake-docker mode to `scripts/test-kluster-build.sh` that fails its first call with I-0097's line, `ERROR: readdirent /home/user/.docker/contexts/meta/<id>: cannot allocate memory`, then passes, and a case that expects two calls, exit 0, and the image listed once. The case fails against today's script, which is how it reproduces I-0097; check that by running the test with the old script's path.
- Update the rows of both scripts in `scripts/README.md` and the build row in `integration/README.md` to name the memory failure.

Waits for no task: it is the first layer.

## Done when

- `scripts/test-kluster-build.sh` passes, its new case among the rest, and its new case fails when given a copy of today's `scripts/kluster-build.sh`.
- `scripts/README.md` and `integration/README.md` name the memory failure as retried.

## Notes
