---
id: S-0129
type: story
nature: remediation
title: flai accept fast-forwarded main to a story's branch and removed its worktree without finishing, then its rebase job ran in the removed worktree's folder, hit the main checkout's uncommitted wip, and sent the story back
status: backlog
owner: bytepunx
created: 2026-12-16T05:57:48Z
updated: 2026-12-16T08:40:59Z
transitions: []
tags: [workflow, upstream, acceptance]
topics: [workflow, issues, review]
touches: [design/issues/I-0109-flai-accept-fast-forwarded-main-to-a-story-s-branch-and-removed-its-worktree.md, design/issues/summary.md]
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
      seconds: 18
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 5
          output: 629
          cache_read: 295877
          cache_write: 5708
          cost: 0.1174
    - kind: orchestrator
      seconds: 145
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 44
          output: 344
          cache_read: 2236854
          cache_write: 214445
          cost: 2.6325
draft: true
cost_of_delay:
  inputs:
    time_lost_per_cycle: 10m
    by: flai
    at: 2026-12-16T05:57:48Z
  value: 25
  by: planner-S-0129
  at: 2026-12-16T06:08:48Z
forecast:
  duration: 40m
  delivery: 2026-12-16T18:02:00Z
  basis: "Its own forecast of 40m; 18th in the pull order with an in-progress limit of 2, behind S-0107, S-0109, S-0111, S-0112, S-0118, S-0119, S-0121, S-0122, S-0124, S-0125, S-0130, S-0131, S-0132, S-0110, S-0114, S-0120, S-0123, S-0126 and S-0128."
  by: flai
  at: 2026-12-16T08:40:59Z
---
# S-0129 flai accept fast-forwarded main to a story's branch and removed its worktree without finishing, then its rebase job ran in the removed worktree's folder, hit the main checkout's uncommitted wip, and sent the story back

## Goal

This story remediates [I-0109](../../../design/issues/I-0109-flai-accept-fast-forwarded-main-to-a-story-s-branch-and-removed-its-worktree.md), "flai accept fast-forwarded main to a story's branch and removed its worktree without finishing, then its rebase job ran in the removed worktree's folder, hit the main checkout's uncommitted wip, and sent the story back". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0109 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0109 is closed with `flai issue close I-0109 --reason` saying what fixed it

## Tasks
- T-0578 Trace I-0109's cause in flai accept and flai serve's rebase job, and write the cause and a proposed fix into I-0109
- T-0579 Record I-0109's defect in system-flow and close I-0109 as transferred

## Notes

Cost of delay inputs set by flai from I-0109. time_lost_per_cycle 10m: 10m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-16T05:46:25Z, 0 days before this story; under one cycle counts as one).

### Planning

The cause is in flai, not in this repository. I-0109's instance shows three faults:

- `flai accept` fast-forwarded main to `story/S-0108` and removed its worktree, then stopped before its move to `done` and its `accept and archive` commit.
- flai serve's rebase-and-resolve job ran `flai stream sync S-0108` in the leftover folder, which had no `.git` file, so git resolved the main checkout.
- The sync counted the main checkout's uncommitted `wip/` and `design/digest/` paths as the worktree's, and flai sent the story back.

D-0107 says a defect in flai is fixed in system-flow, and its issue here is closed as transferred. A story here is kept when it ships its own mitigation, as S-0089 and S-0079 were. No mitigation fits here: the acceptance and the rebase job are flai's own steps, and no script or file of authstar's runs in them. So the plan traces the cause and transfers the defect:

- T-0578 traces the cause from flai serve's job record and flai's code, read-only, and writes it with a proposed fix into I-0109.
- T-0579 records the defect in system-flow, with the operator's permission, and closes I-0109 as transferred.

Criterion 1 cannot be met in this repository as worded. The plan's thread asks the operator to keep the story with a reworded criterion 1, or to cancel it and transfer I-0109 themselves. The tasks assume the first answer.

Touches, and where each came from:

- I-0109's file: from the goal and criterion 2. T-0578 writes its `## Cause`; T-0579 closes it.
- `design/issues/summary.md`: from criterion 2, since `flai issue close` writes it again.
- `flai touches suggest` on `design/issues/summary.md` found only other issue files, none above 7%, and none this story changes.
- No folder touch. No `after`: the story reads no other open story's output.

Figures:

- Forecast: `flai forecast` gave 7m from size 4 (2 criteria, 2 touches). Raised to 40m: tracing the cause means reading flai serve's job logs and flai's accept and rebase-job code in system-flow's checkout, then a write in that checkout, the markdown tier at close-out, and the review deploy and checks D-0057 asks of every story while the kluster host action is on. Delivery is flai's 2026-12-16T13:36Z plus the 33m.
- Cost of delay: `flai cod` gave 25.00 USD a week, from `time_lost_per_cycle` 10m at 150 USD an hour. It stands as computed: one occurrence so far, and its fix by hand took about 10m. The input is the operator's.
