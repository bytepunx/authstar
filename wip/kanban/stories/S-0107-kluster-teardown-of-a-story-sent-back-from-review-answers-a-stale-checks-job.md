---
id: S-0107
type: story
nature: remediation
title: kluster_teardown of a story sent back from review answers a stale checks job and never runs, so its agent cannot get a fresh namespace
status: ready
owner: bytepunx
created: 2026-12-08T05:30:04Z
updated: 2026-12-16T02:39:07Z
transitions:
  - to: ready
    at: 2026-12-16T02:39:07Z
    by: bytepunx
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
      seconds: 319
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 243
          output: 27531
          cache_read: 8891416
          cache_write: 399213
          cost: 4.9317
    - kind: orchestrator
      seconds: 43
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 31
          output: 204
          cache_read: 973589
          cache_write: 198572
          cost: 1.2573
cost_of_delay:
  inputs:
    time_lost_per_cycle: 15m
    by: flai
    at: 2026-12-08T05:30:04Z
  value: 37.5
  by: planner-S-0107
  at: 2026-12-09T00:16:52Z
forecast:
  duration: 45m
  delivery: 2026-12-16T11:52:00Z
  basis: "Its own forecast of 45m; 4th in the pull order with an in-progress limit of 2, behind S-0117, S-0102, S-0104 and S-0105."
  by: flai
  at: 2026-12-16T02:23:17Z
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
- T-0471 Find whether flai 1.115.56 still answers a story's teardown with a waiting checks job that never runs
- T-0472 Close I-0086 on the flai commit that fixed it, or ask the operator to file it in system-flow

## Notes

Cost of delay inputs set by flai from I-0086. time_lost_per_cycle 15m: 15m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-07T23:40:53Z, 0.2 days before this story; under one cycle counts as one).

### Planning

Replanned on 2026-12-10, after the operator finalized the story without answering TH-0199. The plan takes that as keeping the story in authstar, with its criteria as written.

Proposed fix, from the instance. The cause is in flai, not in this repository. The teardown never reaches `scripts/kluster-teardown.sh`. flai serve's kluster queue answers the request itself, with `started: false` and the id of a checks job, `S-0093-checks-20261207T232927Z`, `ahead 1`. At system-flow 1ac5f61ef, the flai 1.115.56 the host runs, the rule under "one job per story" in `flai/internal/serve/kluster_requests.go` still answers a teardown with any job of the story that waits or runs, whatever its kind. Why that checks job still waited at 23:40Z is not known. It may have queued behind another job, been held by an upgrade's drain, or been left in the queue after it ended. The fix, if it still occurs, belongs in system-flow's queue: answer a teardown only with a job of the story that runs, and let it take a waiting checks job's place. No script, test, or document of authstar can change what flai serve answers.

Tasks, in two layers:

| Layer | Task | Nature | Waits for | Why |
|-------|------|--------|-----------|-----|
| 1 | T-0471 | research | none | finds why the checks job waited and whether the installed flai still lets it happen |
| 2 | T-0472 | remediation | T-0471 | closes I-0086 on the fix, or asks the operator to file it upstream; reads T-0471's finding and changes the same issue file |

Touches:

| Path | Source | Why |
|------|--------|-----|
| `design/issues/I-0086-kluster-teardown-of-a-story-sent-back-from-review-answers-a-stale-checks-job.md` | declared, design | T-0471 bumps it if the cause still occurs; T-0472 closes it |
| `design/issues/summary.md` | declared, co-change | lists I-0086, and changes with every issue that closes |

`flai touches suggest S-0107` lists only other issue files that change with these two, in 1 to 8% of their commits. None is on this story's path. Neither kluster script is touched: the teardown never runs them. No folder touch. No `after`: the story reads no other open story's output.

Figures:

- Forecast 45m, up from flai's 10m. flai's figure is 140 s per unit of size over 47 done remediation stories, times size 4. It does not see T-0471's reading of flai serve's code and journal, about 25m, nor the close-out, about 10m. The delivery moves by the same 35m, to 2026-12-11T01:15:00Z.
- Cost of delay 37.50 USD a week, as `flai cod S-0107` works it out from the operator's input: 15m lost per 168h cycle at 150 USD an hour. It stands: it is what each recurrence costs a story sent back from review, until flai's queue is fixed.
