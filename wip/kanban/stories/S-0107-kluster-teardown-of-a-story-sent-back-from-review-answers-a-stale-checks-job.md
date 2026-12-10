---
id: S-0107
type: story
nature: remediation
title: kluster_teardown of a story sent back from review answers a stale checks job and never runs, so its agent cannot get a fresh namespace
status: backlog
owner: bytepunx
created: 2026-12-08T05:30:04Z
updated: 2026-12-10T21:51:35Z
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
      seconds: 146
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 187
          output: 9024
          cache_read: 6954316
          cache_write: 308389
          cost: 3.3305
    - kind: orchestrator
      seconds: 25
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 17
          output: 115
          cache_read: 539464
          cache_write: 101942
          cost: 0.6875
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
  delivery: 2026-12-10T23:36:00Z
  basis: "flai's 10m (140 s per unit of size over 47 done remediation stories, times size 4) plus 10m for the close-out and the issue's closing commit; 5th in the pull order with an in-progress limit of 2."
  by: planner-S-0107
  at: 2026-12-10T20:38:42Z
finalized:
  by: bytepunx
  at: 2026-12-10T21:51:35Z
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

Proposed fix, from the instance. The cause is in flai, not in this repository. The teardown never reaches `scripts/kluster-teardown.sh`. flai serve's kluster queue answers the request itself, with `started: false` and the id of a checks job, `S-0093-checks-20261207T232927Z`. Its `Answer.Started` is false "when a job of the story was waiting or running already and its id is answered" (system-flow `flai/internal/kluster/request.go`). That matches by story, whatever the job's kind. The checks job had ended by then, but the queue still counted it as waiting or running. The fix belongs in system-flow's queue: match a request only to a live job of the same kind, and clear a checks job's entry when it ends. No script, test, or document of authstar can change what flai serve answers. That is why S-0092 was cancelled for I-0087 (system-flow I-0453). The plan thread, TH-0199, asks the operator whether to cancel this story the same way and file I-0086 upstream.

Rechecked on 2026-12-10 at system-flow's head. `answerReview` and `found` in `flai/internal/serve/kluster_requests.go` still answer a request with any job of the story that `jobOf` finds, whatever its kind. system-flow still has no issue for it.

Tasks: none, until TH-0199 is answered. Cancelling the story needs none. Keeping it needs one task that closes I-0086, naming the upstream issue, and a reworded criterion 1.

Touches:

| Path | Source | Why |
|------|--------|-----|
| `design/issues/I-0086-kluster-teardown-of-a-story-sent-back-from-review-answers-a-stale-checks-job.md` | design | criterion 2 closes it |
| `design/issues/summary.md` | co-change | lists I-0086, and changes with every issue that closes |

The story declared no touches. `flai touches suggest S-0107` needs a path to start from, so it was run from the issue and `scripts/kluster-teardown.sh`. It listed only `scripts/lib-kluster.sh` (3 of 6 commits). Neither script is touched: the teardown never runs, so neither is on the fault's path. No folder touch. No `after`: the story reads no other open story's output.

Figures:

- Forecast 20m, up from flai's 10m. flai's figure is 140 s per unit of size over 47 done remediation stories, times size 4. The close-out and the issue's closing commit take minutes whatever the size, so 10m is added. The delivery moves by the same 10m, to 2026-12-10T23:36:00Z.
- Cost of delay 37.50 USD a week, as `flai cod S-0107` works it out from the operator's input: 15m lost per 168h cycle at 150 USD an hour. It stands: it is what each recurrence costs a story sent back from review, until flai's queue is fixed.
