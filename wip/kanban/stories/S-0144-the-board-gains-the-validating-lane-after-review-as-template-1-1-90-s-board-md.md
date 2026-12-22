---
id: S-0144
type: story
nature: improvement
title: The board gains the validating lane after review, as template 1.1.90's board.md has it, so acceptance lands stories on main one at a time
status: backlog
owner: bytepunx
created: 2026-12-22T03:28:00Z
updated: 2026-12-22T03:30:57Z
transitions: []
tags: [workflow]
topics: [workflow, acceptance, merge-queue]
touches: [design/workflows/board.md, system-flow.yaml]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
forecast:
  duration: 45m
  delivery: 2026-12-23T00:34:00Z
  basis: "flai forecast's 25m (208 s per unit over 5 done improvement stories, size 7), raised 20m: the move to review needs a kluster deploy and checks on the story's namespace, and a change to system-flow.yaml selects the kluster test tier in the close-out."
  by: planner-S-0144
  at: 2026-12-22T03:30:21Z
finalized:
  by: bytepunx
  at: 2026-12-22T03:30:57Z
---
# S-0144 The board gains the validating lane after review, as template 1.1.90's board.md has it, so acceptance lands stories on main one at a time

## Goal

Give this project's board the validating lane, `validate`, after `review`, as template 1.1.90's `design/workflows/board.md` has it (ADR-0394 in system-flow). The upgrade from 1.1.86 to 1.1.90 (2f806d24) set the lane's limit in `wip/kanban/board.md` (`validate: 1`), but it never changes a `design/workflows/board.md` the project already has. So the board shows no `validate` column, and `flai check` warns `board.wip-state` on that limit.

## Acceptance criteria

- [ ] `design/workflows/board.md` has the state `{name: validate, aliases: [validating], kind: waiting, limit: true, runs: {suites: [...], kluster: [deploy, checks]}}` between `review` and `done`. The suites are the ones this story settles in the Notes.
- [ ] The transitions are the template's. Review moves to validate: for stories by flai and the operator, with `children-closed` and `criteria-ticked`, and for epics with `criteria-ticked`. The acceptance with the `accept` effect leaves from `validate` alone, with `children-closed`, `criteria-ticked`, `kluster-verified`, and `verify: all`. Validate moves to in-progress as a send-back, and back to review with a reason. The cascade cancels from `[review, validate]`. Tasks still move from review to done.
- [ ] `review` names no `runs`: the cluster's deploy and checks move to the lane, as the template's board has them.
- [ ] Every suite the lane's `runs` names is a suite of at least one tier in `system-flow.yaml`, so `flai check` reports no `workflow.suite`.
- [ ] `flai check --strict` passes on main with no `board.wip-state` warning, and the board shows the `validate` column.

## Tasks

## Notes

Source of the lines to copy: `template/root/design/workflows/board.md` in system-flow at template 1.1.90. The runbook is `docs/operators/runbooks/change-the-board.md` § Run stories onto main through the validating lane.

To settle before this is finalized: the template's lane runs the suites `integration` and `smoke`. No tier here gives a `suite:`, so each tier is the suite of its own name, and neither `integration` nor `smoke` exists. Recommended: give the five `*-integration` tiers (chronicle, herald, keep, lookout, tower) `suite: integration` in `system-flow.yaml`, and have the lane run `[integration]` alone, since there is no smoke tier. The other choice is a lane that runs only the cluster's deploy and checks, which changes nothing in `system-flow.yaml`.

The move to review keeps its `verify: {suites: all, severity: warn}` as this project has it. The manifest has no `merge_queue` keys, so `workflow.lane-merge-queue` has nothing to advise.

By ADR-0301 §7, a story whose branch changes `design/workflows/board.md` is accepted by the operator alone.
