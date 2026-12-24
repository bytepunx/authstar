---
id: S-0123
type: story
nature: improvement
title: The move to review rebases a story's branch over a wip-only main commit, so a namespace the agent deployed and checked at the old head is redeployed in place and its second golden-path run fails on I-0092
status: in-progress
owner: bytepunx
created: 2026-12-16T00:37:30Z
updated: 2026-12-24T06:04:42Z
transitions:
  - to: ready
    at: 2026-12-22T12:47:24Z
    by: orchestrator
  - to: in-progress
    at: 2026-12-22T12:47:31Z
    by: agent-S-0123
blocked:
  - from: 2026-12-22T12:49:28Z
    reason: awaiting the operator on TH-0297
tags: [kluster, workflow, upstream]
topics: [kluster, review, workflow]
touches: [design/issues/I-0104-the-move-to-review-rebases-a-story-s-branch-over-a-wip-only-main-commit-so-a.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 118
  priced_by: harness
  turns:
    - day: 2026-12-22
      ceremony: 1
      work: 16
  models:
    - model: claude-opus-5-5
      input: 40
      output: 8970
      cache_read: 1868564
      cache_write: 126622
      cost: 1.5662
  strategic:
    - kind: planner
      seconds: 918
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 132
          output: 12411
          cache_read: 10499054
          cache_write: 76943
          cost: 2.9641
    - kind: orchestrator
      seconds: 151
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 52
          output: 382
          cache_read: 1757977
          cache_write: 293068
          cost: 2.2068
cost_of_delay:
  inputs:
    time_lost_per_cycle: 30m
    by: flai
    at: 2026-12-16T00:37:30Z
  value: 75
  by: planner-S-0123
  at: 2026-12-16T03:06:50Z
forecast:
  duration: 1h
  delivery: 2026-12-22T21:10:00Z
  basis: "Its own forecast of 1h; 3rd in the pull order with an in-progress limit of 2, behind S-0110 and S-0114."
  by: flai
  at: 2026-12-22T11:16:10Z
finalized:
  by: bytepunx
  at: 2026-12-22T12:07:11Z
---
# S-0123 The move to review rebases a story's branch over a wip-only main commit, so a namespace the agent deployed and checked at the old head is redeployed in place and its second golden-path run fails on I-0092

## Goal

This story remediates [I-0104](../../../design/issues/I-0104-the-move-to-review-rebases-a-story-s-branch-over-a-wip-only-main-commit-so-a.md), "The move to review rebases a story's branch over a wip-only main commit, so a namespace the agent deployed and checked at the old head is redeployed in place and its second golden-path run fails on I-0092". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0104 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0104 is closed with `flai issue close I-0104 --reason` saying what fixed it

## Tasks
- T-0507 Transfer I-0104 to system-flow as an issue there, and close it here as transferred
- T-0508 Show that a deploy still counts after a rebase over a wip-only main commit, and close I-0104

## Notes

Cost of delay inputs set by flai from I-0104. time_lost_per_cycle 30m: 30m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-16T00:26:18Z, 0 days before this story; under one cycle counts as one).

### Planning

The cause is in flai, not in this repository. Read in system-flow at `bb54739d9`:

- flai serve's state job for the review state rebases the branch onto main when the story enters review, before its cluster steps (`flai/internal/serve/statejob.go`). The baseline workflow's review state runs `kluster: [deploy, checks]`.
- `kluster.AtHead` (`flai/internal/kluster/evidence.go`) requires the recorded deploy's commit to be in the head's history, and only then diffs the two. After a rebase it never is, so even a wip-only main commit makes flai serve redeploy in place. `statejob.go`'s `movedOff` says as much.
- The fix belongs in flai: judge by the diff between the deployed commit's tree and the head's tree, whatever their ancestry. This repository cannot make it. The plan's thread asks the operator how S-0123 reaches system-flow. The tasks assume the recommended answer: T-0507 records the cause and files the fix there, and T-0508 proves the host's flai carries it, then closes I-0104.

Until the fix lands, D-0179's workaround stands: sync before a fresh deploy, and move to review only while the branch holds main. S-0122 (I-0092) removes the failed second golden-path run, but not the redeploy.

Touches, and where each came from:

| Touch | Source | Task |
|-------|--------|------|
| I-0104's file | design: the criteria name it; `flai touches suggest` found no co-change | T-0507, T-0508 |
| `design/issues/summary.md` | layout: kept in step with every issue | T-0507, T-0508 |

No code touch: nothing in this repository causes the rebase or the judgement. No folder touch. No `after`: the story reads no other open story's output.

Figures:

- Forecast: `flai forecast` gave 10m. Raised to 1h, because T-0508 needs a kluster deploy and checks run, 15 to 50 minutes in I-0092's instances. The delivery holds only once the host's flai carries the fix.
- Cost of delay: `flai cod` gave 75.00 USD a week from the input `time_lost_per_cycle` 30m, at 150 USD an hour. It stands as computed. Each instance costs a redeploy, and while I-0092 is open also a failed review and a teardown, so 30m may be low. Changing the input is the operator's call.
