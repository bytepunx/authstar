---
id: T-0498
type: task
nature: remediation
title: "Close I-0097 naming the retry of a build that fails on \"cannot allocate memory\""
status: backlog
parent: S-0119
owner: bytepunx
created: 2026-12-16T02:49:28Z
updated: 2026-12-16T02:49:28Z
transitions: []
stream: S-0119
tags: [kluster]
touches: [design/issues/I-0097-a-kluster-image-build-fails-at-once-with-docker-s-readdirent-cannot-allocate.md, design/issues/summary.md]
after: [T-0497]
usage:
  source: sum
  seconds: 0
  models: []
  strategic:
    - kind: orchestrator
      seconds: 6
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 0
          output: 10
          cache_read: 32654
          cache_write: 742
          cost: 0.0359
---
# T-0498 Close I-0097 naming the retry of a build that fails on "cannot allocate memory"

## Work

- Run `flai issue close I-0097 --reason` with a reason that names the fix: `scripts/kluster-build.sh` retries a build whose output names `cannot allocate memory`, and the case in `scripts/test-kluster-build.sh` that reproduces I-0097, with T-0497's commit.

Waits for T-0497, whose fix and test the reason names.

## Done when

- I-0097 is closed with that reason, and `design/issues/summary.md` no longer lists it as open.
- `flai check --strict` is clean.

## Notes
