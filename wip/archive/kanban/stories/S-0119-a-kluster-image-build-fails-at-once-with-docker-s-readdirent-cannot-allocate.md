---
id: S-0119
type: story
nature: remediation
title: "A kluster image build fails at once with docker's \"readdirent ... cannot allocate memory\" on its context directory, and kluster-build.sh does not retry it"
status: done
owner: bytepunx
created: 2026-12-15T23:58:25Z
updated: 2026-12-17T10:33:34Z
transitions:
  - to: ready
    at: 2026-12-16T02:53:00Z
    by: orchestrator
  - to: in-progress
    at: 2026-12-17T09:48:04Z
    by: agent-S-0119
  - to: review
    at: 2026-12-17T10:21:47Z
    by: agent-S-0119
  - to: done
    at: 2026-12-17T10:33:34Z
    by: bytepunx
tags: [kluster]
topics: [kluster, testing]
touches: [scripts/kluster-build.sh, scripts/test-kluster-build.sh, scripts/README.md, integration/README.md, design/issues/I-0097-a-kluster-image-build-fails-at-once-with-docker-s-readdirent-cannot-allocate.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 2034
  priced_by: harness
  turns:
    - day: 2026-12-17
      ceremony: 1
      work: 49
  subagents:
    - type: fork
      runs: 1
      calls: 10
      cost: 0.5123
      last: 2026-12-17T09:48:48Z
  models:
    - model: claude-opus-5-5
      input: 134
      output: 15288
      cache_read: 8347026
      cache_write: 168780
      cost: 3.2604
  strategic:
    - kind: planner
      seconds: 99
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 28
          output: 8668
          cache_read: 979637
          cache_write: 72533
          cost: 0.9497
    - kind: orchestrator
      seconds: 129
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 41
          output: 344
          cache_read: 1455346
          cache_write: 180951
          cost: 1.7578
cost_of_delay:
  inputs:
    time_lost_per_cycle: 15m
    by: flai
    at: 2026-12-15T23:58:25Z
  value: 37.5
  by: planner-S-0119
  at: 2026-12-16T02:49:08Z
forecast:
  duration: 25m
  delivery: 2026-12-17T11:44:00Z
  basis: "Its own forecast of 25m; 1st in the pull order with an in-progress limit of 2, behind S-0118."
  by: flai
  at: 2026-12-17T09:47:56Z
finalized:
  by: orchestrator
  at: 2026-12-16T02:52:29Z
---
# S-0119 A kluster image build fails at once with docker's "readdirent ... cannot allocate memory" on its context directory, and kluster-build.sh does not retry it

## Goal

This story remediates [I-0097](../../../design/issues/I-0097-a-kluster-image-build-fails-at-once-with-docker-s-readdirent-cannot-allocate.md), "A kluster image build fails at once with docker's "readdirent ... cannot allocate memory" on its context directory, and kluster-build.sh does not retry it". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0097 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0097 is closed with `flai issue close I-0097 --reason` saying what fixed it

## Tasks
- T-0497 kluster-build.sh retries a build that fails on "cannot allocate memory", with a fake-docker case that reproduces I-0097
- T-0498 Close I-0097 naming the retry of a build that fails on "cannot allocate memory"

## Notes

Cost of delay inputs set by flai from I-0097. time_lost_per_cycle 15m: 15m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-09T00:50:28Z, 7 days before this story; under one cycle counts as one).

### Planning

Proposed fix, from I-0097's one instance: the failing path, `~/.docker/contexts/meta/<id>`, is the docker CLI's context metadata, not the build context. The kernel answered `ENOMEM` while host memory was short, and minutes later 45 GB was free, so the failure is the host's and passes on a later attempt. Add `cannot allocate memory` to the `transient` pattern in `scripts/kluster-build.sh`, so such a build runs again within `KLUSTER_BUILD_ATTEMPTS` with the same backoff, and reproduce the instance with a fake-docker case in `scripts/test-kluster-build.sh`.

Touches, and where each came from (`flai touches suggest` listed nothing, since the story declared no touches):

| Touch | Source | Why |
|-------|--------|-----|
| `scripts/kluster-build.sh` | design (I-0097) | Holds the `transient` pattern that decides a retry |
| `scripts/test-kluster-build.sh` | layout | The fake-docker behavior test of that retry; the reproducing case goes here |
| `scripts/README.md` | layout | Its rows for both scripts list each retried line and each test case |
| `integration/README.md` | layout | Its build row says only a transient registry failure is retried; a host memory failure is now too |
| `design/issues/I-0097-a-kluster-image-build-fails-at-once-with-docker-s-readdirent-cannot-allocate.md` | design (criterion 2) | `flai issue close` writes it |
| `design/issues/summary.md` | layout | `flai issue close` rewrites it |

No folder touch. No `after`: S-0119 reads no open story's output.

Figures:

- Forecast 25m, delivery 2026-12-16T08:23:00Z. flai gave 5m on size 2 with no touches; S-0062, the same kind of change to the same script, was planned at 25m, so 25m stands, and the delivery moves 20m later with it.
- Cost of delay 37.50 USD a week, from flai's input of 15m lost per 168h cycle at 150 USD an hour. It stands as `flai cod` gives it.
