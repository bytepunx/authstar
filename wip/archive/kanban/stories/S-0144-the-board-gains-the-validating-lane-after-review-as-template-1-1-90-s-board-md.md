---
id: S-0144
type: story
nature: improvement
title: The board gains the validating lane after review, as template 1.1.90's board.md has it, so acceptance lands stories on main one at a time
status: done
owner: bytepunx
created: 2026-12-22T03:28:00Z
updated: 2026-12-22T08:16:36Z
transitions:
  - to: ready
    at: 2026-12-22T03:31:25Z
    by: assistant-c-20261222T032132Z-b68155
  - to: in-progress
    at: 2026-12-22T07:04:17Z
    by: agent-S-0144
  - to: review
    at: 2026-12-22T07:55:02Z
    by: agent-S-0144
  - to: done
    at: 2026-12-22T08:16:36Z
    by: bytepunx
tags: [workflow]
topics: [workflow, acceptance, merge-queue]
touches: [design/workflows/board.md, system-flow.yaml, design/issues/I-0099-a-story-s-worktree-starts-with-no-node-modules-so-its-close-out-stops-at-the.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 3055
  priced_by: harness
  empty_wakes: 2
  turns:
    - day: 2026-12-22
      ceremony: 1
      empty_wakes: 2
      work: 38
  models:
    - model: claude-opus-5-5
      input: 88
      output: 12409
      cache_read: 5341731
      cache_write: 158177
      cost: 2.5823
  strategic:
    - kind: planner
      seconds: 89
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 26
          output: 10705
          cache_read: 936816
          cache_write: 71165
          cost: 0.9709
    - kind: orchestrator
      seconds: 178
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 43
          output: 296
          cache_read: 1477649
          cache_write: 287869
          cost: 1.9319
cost_of_delay:
  inputs:
    time_lost_per_cycle: 15m
    by: orchestrator
    at: 2026-12-22T03:31:26Z
  value: 37.5
  by: planner-S-0144
  at: 2026-12-22T03:32:18Z
forecast:
  duration: 45m
  delivery: 2026-12-22T16:45:00Z
  basis: "flai forecast's 25m (208 s per unit over 5 done improvement stories, size 7), raised 20m: the move to review needs a kluster deploy and checks on the story's namespace, and a change to system-flow.yaml selects the kluster test tier in the close-out; delivery is flai's 16:25Z, 3rd in the pull order, plus the same 20m."
  by: planner-S-0144
  at: 2026-12-22T03:34:04Z
finalized:
  by: bytepunx
  at: 2026-12-22T03:30:57Z
---
# S-0144 The board gains the validating lane after review, as template 1.1.90's board.md has it, so acceptance lands stories on main one at a time

## Goal

Give this project's board the validating lane, `validate`, after `review`, as template 1.1.90's `design/workflows/board.md` has it (ADR-0394 in system-flow). The upgrade from 1.1.86 to 1.1.90 (2f806d24) set the lane's limit in `wip/kanban/board.md` (`validate: 1`), but it never changes a `design/workflows/board.md` the project already has. So the board shows no `validate` column, and `flai check` warns `board.wip-state` on that limit.

## Acceptance criteria

- [x] `design/workflows/board.md` has the state `{name: validate, aliases: [validating], kind: waiting, limit: true, runs: {suites: [integration], kluster: [deploy, checks]}}` between `review` and `done`
- [x] The five integration tiers in `system-flow.yaml` (`chronicle-integration`, `herald-integration`, `keep-integration`, `lookout-integration`, `tower-integration`) each give `suite: integration`, and `flai test --suite integration --all` runs those five and no other tier
- [x] The transitions are the template's. Review moves to validate: for stories by flai and the operator, with `children-closed` and `criteria-ticked`, and for epics with `criteria-ticked`. The acceptance with the `accept` effect leaves from `validate` alone, with `children-closed`, `criteria-ticked`, `kluster-verified`, and `verify: all`. Validate moves to in-progress as a send-back, and back to review with a reason. The cascade cancels from `[review, validate]`. Tasks still move from review to done.
- [x] `review` names no `runs`: the cluster's deploy and checks move to the lane, as the template's board has them
- [x] `flai check --strict` reports no `workflow.suite` and no `board.wip-state`, and the board shows the `validate` column with the limit 1

## Tasks
- T-0600 Give the five *-integration tiers suite: integration in system-flow.yaml
- T-0601 Give design/workflows/board.md the validate lane after review, as template 1.1.90's board has it

## Notes

Source of the lines to copy: `template/root/design/workflows/board.md` in system-flow at template 1.1.90. The runbook is `docs/operators/runbooks/change-the-board.md` § Run stories onto main through the validating lane.

Settled by the operator on 2026-12-22, as recommended (TH-0290): the five `*-integration` tiers get `suite: integration`, and the lane runs `[integration]` alone. The template's lane also runs `smoke`, but no tier here belongs to a smoke suite, so naming it would be a `workflow.suite` error.

The move to review keeps its `verify: {suites: all, severity: warn}` as this project has it. The manifest has no `merge_queue` keys, so `workflow.lane-merge-queue` has nothing to advise.

`wip/kanban/board.md` already sets `validate: 1`. Leave it as it is.

By ADR-0301 §7, a story whose branch changes `design/workflows/board.md` is accepted by the operator alone.

### Planning

Touches:

| Path | Source | Task |
|------|--------|------|
| `design/workflows/board.md` | declared; design (the template's board and the runbook) | T-0601 |
| `system-flow.yaml` | declared; design (TH-0290's `suite: integration`) | T-0600 |

`flai touches suggest` lists only co-change with these two files: `scripts/README.md`, `scripts/test.sh`, `docs/contributors/index.md`, and others that changed with earlier template upgrades or tier edits. None is left to change. No script reads a tier's `suite` key, and `scripts/check-integration-tiers.sh` matches tiers by their `command`, which stays. `wip/kanban/board.md` has the lane's limit already. `design/workflows/README.md` and `docs/contributors/index.md` say nothing the lane makes untrue. The body of `design/workflows/board.md` is the operator's prose on the lane, and T-0601 rewrites it. No folder touch and no `after` on another story: the story reads nothing another open story writes.

Tasks: T-0600 (`system-flow.yaml`) is the first layer. T-0601 (`design/workflows/board.md`) waits for it, because a lane naming `integration` fails `workflow.suite` until a tier is in that suite. Revisited against the story's edited criteria and the system-flow checkout's `template/root/design/workflows/board.md`: T-0601's states and moves are the template's, the move to review keeps `kluster-verified`, and the lane drops only `smoke`. Both tasks stand.

Forecast: 45m. `flai forecast` gave 25m (208 s per unit of size over 5 done improvement stories, size 7). Raised 20m: the move to review needs a kluster deploy and checks on the story's namespace, and the change to `system-flow.yaml` selects the kluster test tier in the close-out. Criterion 2's `flai test --suite integration --all` runs the five integration tiers too, which the close-out selects for no other path here. Delivery: flai's 2026-12-22T16:25:00Z, with the story now ready and 3rd in the pull order, moved by the same 20m, to 2026-12-22T16:45:00Z.

Cost of delay: 37.50 USD a week, from `flai cod` on the operator's input `time_lost_per_cycle: 15m` (set on TH-0290), at 150 USD an hour and one cycle a week. It stands as computed.
