---
id: S-0107
type: story
nature: remediation
title: kluster_teardown of a story sent back from review answers a stale checks job and never runs, so its agent cannot get a fresh namespace
status: backlog
owner: bytepunx
created: 2026-12-08T05:30:04Z
updated: 2026-12-09T00:16:52Z
transitions: []
tags: [integration]
topics: [kluster, workflow]
touches: [design/issues/I-0086-kluster-teardown-of-a-story-sent-back-from-review-answers-a-stale-checks-job.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: sum
  seconds: 0
  models: []
  strategic:
    - kind: planner
      seconds: 11
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 23
          output: 1857
          cache_read: 1099477
          cache_write: 17424
          cost: 0.5136
    - kind: orchestrator
      seconds: 6
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 3
          output: 19
          cache_read: 126462
          cache_write: 11006
          cost: 0.147
draft: true
cost_of_delay:
  inputs:
    time_lost_per_cycle: 15m
    by: flai
    at: 2026-12-08T05:30:04Z
  value: 37.5
  by: planner-S-0107
  at: 2026-12-09T00:16:52Z
forecast:
  duration: 20m
  delivery: 2026-12-09T03:19:00Z
  basis: "flai's 6m (153 s per unit of size over 46 done remediation stories, times size 2) raised to 20m for the close-out and the issue's closing commit, which take minutes whatever the size; delivery moved by the same 14m."
  by: planner-S-0107
  at: 2026-12-09T00:16:52Z
---
# S-0107 kluster_teardown of a story sent back from review answers a stale checks job and never runs, so its agent cannot get a fresh namespace

## Goal

This story remediates [I-0086](../../../design/issues/I-0086-kluster-teardown-of-a-story-sent-back-from-review-answers-a-stale-checks-job.md), "kluster_teardown of a story sent back from review answers a stale checks job and never runs, so its agent cannot get a fresh namespace". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0086 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0086 is closed with `flai issue close I-0086 --reason` saying what fixed it

## Tasks

## Notes

Cost of delay inputs set by flai from I-0086. time_lost_per_cycle 15m: 15m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-07T23:40:53Z, 0.2 days before this story; under one cycle counts as one).

### Planning

Proposed fix, from the instance. The cause is in flai, not in this repository. The teardown never reaches `scripts/kluster-teardown.sh`. flai serve's kluster queue answers the request itself, with `started: false` and the id of a checks job, `S-0093-checks-20261207T232927Z`. Its `Answer.Started` is false "when a job of the story was waiting or running already and its id is answered" (system-flow `flai/internal/kluster/request.go`). That matches by story, whatever the job's kind. The checks job had ended by then, but the queue still counted it as waiting or running. The fix belongs in system-flow's queue: match a request only to a live job of the same kind, and clear a checks job's entry when it ends. No script, test, or document of authstar can change what flai serve answers. That is why S-0092 was cancelled for I-0087 (system-flow I-0453). The plan thread asks the operator whether to cancel this story the same way and file I-0086 upstream.

Touches:

| Path | Source | Why |
|------|--------|-----|
| `design/issues/I-0086-kluster-teardown-of-a-story-sent-back-from-review-answers-a-stale-checks-job.md` | design | criterion 2 closes it |
| `design/issues/summary.md` | co-change | lists I-0086, and changes with every issue that closes |

The story declared no touches. `flai touches suggest S-0107` needs a path to start from, so it was run from the issue and `scripts/kluster-teardown.sh`. It listed only `scripts/lib-kluster.sh` (3 of 6 commits). Neither script is touched: the teardown never runs, so neither is on the fault's path. No folder touch. No `after`: the story reads no other open story's output.

Figures:

- Forecast 20m, up from flai's 6m. flai's figure is 153 s per unit of size over 46 done remediation stories, times size 2. The close-out and the issue's closing commit take minutes whatever the size, so they are added. The delivery moves by the same 14m.
- Cost of delay 37.50 USD a week, as `flai cod S-0107` works it out from the operator's input: 15m lost per 168h cycle at 150 USD an hour. It stands: it is what each recurrence costs a story sent back from review, until flai's queue is fixed.
