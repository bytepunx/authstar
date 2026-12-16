---
id: S-0108
type: story
nature: remediation
title: "Accepted stories' code does not reach main: S-0002 and S-0004 were archived but their branches were never merged"
status: done
owner: bytepunx
created: 2026-12-08T05:38:50Z
updated: 2026-12-16T05:57:47Z
transitions:
  - to: ready
    at: 2026-12-16T02:39:14Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-16T05:21:07Z
    by: agent-S-0108
  - to: review
    at: 2026-12-16T05:36:54Z
    by: agent-S-0108
  - to: in-progress
    at: 2026-12-16T05:45:08Z
    by: flai
  - to: review
    at: 2026-12-16T05:46:56Z
    by: agent-S-0108
  - to: done
    at: 2026-12-16T05:57:47Z
    by: bytepunx
tags: []
topics: [workflow, testing]
touches: [scripts/check-accepted-landed.sh, scripts/check-accepted-landed.test.sh, scripts/test.sh, scripts/README.md, system-flow.yaml, design/issues/I-0004-accepted-stories-code-does-not-reach-main-s-0002-and-s-0004-were-archived-but.md, design/issues/summary.md, design/issues/I-0108-flai-guard-refuses-a-task-sub-agent-s-sh-run-of-a-script-under-its-own-task.md, design/issues/I-0099-a-story-s-worktree-starts-with-no-node-modules-so-its-close-out-stops-at-the.md, design/issues/I-0102-flai-check-finds-roles-baseline-outside-the-story-at-close-out.md, design/issues/I-0109-flai-accept-fast-forwarded-main-to-a-story-s-branch-and-removed-its-worktree.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1071
  priced_by: harness
  turns:
    - day: 2026-12-16
      ceremony: 4
      hand_edits: 1
      work: 56
  subagents:
    - type: fork
      runs: 1
      calls: 6
      cost: 0.3069
      last: 2026-12-16T05:22:09Z
  models:
    - model: claude-opus-5-5
      input: 156
      output: 27952
      cache_read: 10043736
      cache_write: 189597
      cost: 4.0474
  strategic:
    - kind: planner
      seconds: 31
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 33
          output: 4482
          cache_read: 1721152
          cache_write: 24934
          cost: 0.8252
    - kind: orchestrator
      seconds: 94
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 31
          output: 240
          cache_read: 1069349
          cache_write: 183718
          cost: 1.3424
cost_of_delay:
  inputs:
    time_lost_per_cycle: 9m
    by: flai
    at: 2026-12-08T05:38:50Z
  value: 22.5
  by: planner-S-0108
  at: 2026-12-09T00:18:39Z
forecast:
  duration: 1h
  delivery: 2026-12-16T09:38:00Z
  basis: "Its own forecast of 1h; 1st in the pull order with an in-progress limit of 2, behind S-0105 and S-0107."
  by: flai
  at: 2026-12-16T05:01:02Z
finalized:
  by: bytepunx
  at: 2026-12-09T05:17:49Z
---
# S-0108 Accepted stories' code does not reach main: S-0002 and S-0004 were archived but their branches were never merged

## Goal

This story remediates [I-0004](../../../design/issues/I-0004-accepted-stories-code-does-not-reach-main-s-0002-and-s-0004-were-archived-but.md), "Accepted stories' code does not reach main: S-0002 and S-0004 were archived but their branches were never merged". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0004 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0004 is closed with `flai issue close I-0004 --reason` saying what fixed it

## Tasks
- T-0447 check-accepted-landed.sh fails when a done story's branch holds work main lacks, with a test reproducing I-0004
- T-0448 The scripts tier runs check-accepted-landed.sh and its test
- T-0450 Close I-0004 naming flai accept's landing and the new check

## Notes

Cost of delay inputs set by flai from I-0004. time_lost_per_cycle 9m: 20m per occurrence × 2 occurrences ÷ 4.5 cycles of 168h (first reported 2026-11-06T17:53:19Z, 31.5 days before this story).

### Planning

What the planner found on main on 2026-12-09, with git reads only:

- Both instances are repaired. `5263a886` and `af55c04e` (2026-11-06) merged `story/S-0002` and `story/S-0004` into main; both branches are ancestors of main now.
- The cause was the acceptance itself. S-0002's acceptance `e34a1c33` has one parent and holds none of the branch's commits: it moved the item and nothing else.
- Acceptances since land the branch. S-0006's `1a44ac70` and S-0094's `9265dc5b` sit on top of their stories' rebased commits, so `flai accept` now rebases the branch and fast-forwards main to it. `git branch -a --no-merged` lists no done story's local branch; `origin/story/S-0006` is a stale pre-rebase push of a story whose rebased commits are on main.

The proposed remediation, since the fix of the cause lives in flai and not here: a check in this repository that fails when a done story's branch holds work main lacks, with a test that reproduces I-0004's instance, run from `scripts/test.sh` beside `check-integration-tiers.sh`. Then close I-0004 naming both.

Tasks, in three layers: T-0447 (the check and its test), then T-0448 (the `scripts` tier runs them), then T-0450 (close I-0004).

Touches, file by file:

| Touch | Source |
|-------|--------|
| `scripts/check-accepted-landed.sh` | layout: a new check beside `check-type-tiers.sh` and `check-integration-tiers.sh` |
| `scripts/check-accepted-landed.test.sh` | layout: each `check-*.sh` has a `.test.sh` that `test.sh scripts` runs |
| `scripts/test.sh` | co-change (`flai touches suggest` start path) and layout: it runs the `check-*.sh` scripts and their tests |
| `scripts/README.md` | co-change and layout: one row per script |
| `system-flow.yaml` | co-change and layout: the `scripts` tier's `paths` list each check and its test |
| `design/issues/I-0004-…md` | design: criterion 2 closes it |
| `design/issues/summary.md` | co-change (7%): `flai issue close` regenerates it |

`flai touches suggest` also listed `integration/README.md`, `docs/contributors/index.md`, `scripts/install.sh`, the kluster scripts, `.github/workflows/ci.yml`, and `Makefile`, from unrelated co-changes of `system-flow.yaml` and `scripts/test.sh`. None is predicted: the check runs through `make test` and CI without a change to either. No folder touch.

No `after`: the story reads no output of an open story.

Figures:

- Forecast: `flai forecast` gave 29m (192 s per unit of size over 15 done remediation stories, size 9). Raised to 1h: the check's test builds six throwaway-repository cases, and the check must pass both on the host's local story branches and in CI's clone, which has none. Delivery moved 31m later to match.
- Cost of delay: 22.50 USD a week from `flai cod`, flai's inputs from I-0004 (9m per 168h cycle at 150 USD an hour), unchanged. No instance has been recorded since 2026-11-06, so the figure is an upper bound.
- 2026-12-16T05:45:08Z: moved to in-progress: rebase and resolve job S-0108-20261216T054507Z: flai stream sync S-0108 could not rebase story/S-0108 onto main, and its close-out did not run; its output is in /home/alex/git/bytepunx/authstar/.flai-cache/verify/jobs/S-0108.log; its agent syncs it, closes out again, and moves it to review
