---
id: S-0126
type: story
nature: remediation
title: flai's send-back from review appends its transition line straight after a table in the story's Notes, so the markdown tier fails MD058 on main
status: in-progress
owner: bytepunx
created: 2026-12-16T05:01:02Z
updated: 2026-12-24T06:04:42Z
transitions:
  - to: ready
    at: 2026-12-22T12:47:25Z
    by: orchestrator
  - to: in-progress
    at: 2026-12-22T12:47:31Z
    by: agent-S-0126
blocked:
  - from: 2026-12-22T12:48:49Z
    until: 2026-12-24T06:04:42Z
    reason: awaiting the operator on TH-0296
tags: [workflow, upstream, markdown]
topics: [review, workflow]
touches: [design/issues/I-0107-flai-s-send-back-from-review-appends-its-transition-line-straight-after-a-table.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 81
  priced_by: harness
  turns:
    - day: 2026-12-22
      work: 13
  models:
    - model: claude-opus-5-5
      input: 32
      output: 5842
      cache_read: 1262085
      cache_write: 110593
      cost: 1.2541
  strategic:
    - kind: planner
      seconds: 2153
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 144
          output: 19244
          cache_read: 8520271
          cache_write: 119198
          cost: 3.0431
    - kind: orchestrator
      seconds: 153
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 42
          output: 372
          cache_read: 1191892
          cache_write: 286708
          cost: 1.6067
cost_of_delay:
  inputs:
    time_lost_per_cycle: 10m
    by: flai
    at: 2026-12-16T05:01:02Z
  value: 25
  by: planner-S-0126
  at: 2026-12-16T05:04:08Z
forecast:
  duration: 20m
  delivery: 2026-12-22T14:08:00Z
  basis: "Its own forecast of 20m; 4th in the pull order with an in-progress limit of 2, behind S-0110, S-0114 and S-0123."
  by: flai
  at: 2026-12-22T11:16:10Z
finalized:
  by: bytepunx
  at: 2026-12-22T12:07:14Z
---
# S-0126 flai's send-back from review appends its transition line straight after a table in the story's Notes, so the markdown tier fails MD058 on main

## Goal

This story remediates [I-0107](../../../design/issues/I-0107-flai-s-send-back-from-review-appends-its-transition-line-straight-after-a-table.md), "flai's send-back from review appends its transition line straight after a table in the story's Notes, so the markdown tier fails MD058 on main". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0107 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0107 is closed with `flai issue close I-0107 --reason` saying what fixed it

## Tasks
- T-0515 Record I-0107's cause in system-flow and close I-0107 as transferred

## Notes

Cost of delay inputs set by flai from I-0107. time_lost_per_cycle 10m: 10m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-16T03:38:12Z, 0.1 days before this story; under one cycle counts as one).

### Planning

The cause is in flai, not in this repository. Read in system-flow at `e45220b10` (flai 1.122.8, the host's flai):

- `Repo.Move` in `flai/internal/workitem/rules.go` writes a move's reason into the body with `appendNote(it.Body, "- <now>: moved to <state>: <reason>")`.
- `appendNote` trims the body's trailing newlines and adds the line straight after the body's last line. When the Notes end in a table, the line follows the last row with no blank line, which is MD058. When they end in a paragraph, the same line is a list with no blank line before it, which is MD032.
- Every move with a reason does this, not only the send-back from review: a cancellation and a move back to the backlog too.
- Proposed fix in flai: put a blank line before the note unless the body already ends in a move note, and test it in `rules_test.go` with Notes that end in a table and in a paragraph.
- system-flow has no issue for it yet.

D-0107 says a defect in flai is fixed in system-flow, not here, and its issue here is closed as transferred. The plan's thread asks the operator how S-0126 reaches system-flow, and whether criterion 1 is reworded to suit. The one task assumes the recommended answer: T-0515 records the issue in system-flow with `flai issue new --autocommit` and closes I-0107 here as transferred.

Until flai is fixed, the workaround is the one S-0102 used. When a sent-back story's Notes end in a table, add the blank line with `flai edit S-nnnn --body-stdin --autocommit` (accea9d6).

Touches, and where each came from:

- I-0107's file: from the design, since criterion 2 names it. `flai touches suggest` from it found no co-change (1 of 1161 commits).
- `design/issues/summary.md`: from the layout, since it is kept in step with every issue.
- No code touch: nothing in this repository writes the move note. No folder touch.
- No `after`: the story reads no other open story's output.

Figures:

- Forecast: `flai forecast` gave 4m, from size 2 with no touches. Raised to 20m, because the task also writes in system-flow's main checkout, and the close-out runs the markdown tier over every file. Delivery is flai's 2026-12-16T11:07Z plus the 16m added. No kluster run is planned, since the story changes no deployed path.
- Cost of delay: `flai cod` gave 25.00 USD a week, from `time_lost_per_cycle` 10m at 150 USD an hour. It stands as computed. While a bad note is on main, it stops every story's close-out at the markdown tier, as S-0105's did on MS-0193. So 10m may be low, but changing the input is the operator's call.
- These Notes end in a list, not a table, so that a move with a reason leaves this file lint-clean.
