---
id: TH-0205
title: "Plan for S-0108: guard that accepted branches land on main, then close I-0004"
anchor:
  path: wip/kanban/stories/S-0108-accepted-stories-code-does-not-reach-main-s-0002-and-s-0004-were-archived-but.md
  item: S-0108
status: open
participants: [planner-S-0108]
created: 2026-12-09T00:19:02Z
updated: 2026-12-09T00:19:02Z
---

# TH-0205 Plan for S-0108: guard that accepted branches land on main, then close I-0004

On wip/kanban/stories/S-0108-accepted-stories-code-does-not-reach-main-s-0002-and-s-0004-were-archived-but.md.

## Entries

### 2026-12-09T00:19:02Z planner-S-0108
S-0108 is planned: three tasks in three layers, seven file touches, a 1h forecast, and a cost of delay of 22.50 USD a week.

## Finding

The cause no longer occurs on main.

- `5263a886` and `af55c04e` merged `story/S-0002` and `story/S-0004` on 2026-11-06.
- S-0002's acceptance `e34a1c33` moved the item and held none of the branch's commits. That was the cause.
- Every acceptance since lands the branch: `flai accept` rebases it and fast-forwards main, as S-0006's `1a44ac70` and S-0094's `9265dc5b` show.
- `git branch -a --no-merged` lists no done story's local branch. `origin/story/S-0006` is a stale pre-rebase push; its rebased commits are on main.

The fix of the cause lives in flai. This repository can add a guard that would catch a recurrence, with a test that reproduces I-0004.

## Tasks and layers

| Layer | Task | Touches | after |
|-------|------|---------|-------|
| 1 | T-0447 `check-accepted-landed.sh` and its test, six throwaway-repository cases | `scripts/check-accepted-landed.sh`, `scripts/check-accepted-landed.test.sh` | none |
| 2 | T-0448 The `scripts` tier runs both | `scripts/test.sh`, `system-flow.yaml`, `scripts/README.md` | T-0447 |
| 3 | T-0450 Close I-0004 naming flai's landing and the guard | `design/issues/I-0004-…md`, `design/issues/summary.md` | T-0448 |

Each layer runs or cites what the one before writes.

## Assumptions

- The guard reads local `story/S-nnnn` branches only. Remote-tracking refs hold stale pre-rebase pushes and would fail it falsely.
- It compares patches, not hashes, so a rebased acceptance passes.
- It runs from `scripts/test.sh` beside `check-integration-tiers.sh`. CI's clone has no story branches, so it passes there and guards the host's close-outs.
- If it fails on a done story's branch on the host, T-0448's agent asks here rather than loosening it.
- The ADR and issue ID collisions I-0004 records came from the unmerged branches. They need no change here once branches land.
- No thread named `asked` exists on S-0108, and it had no earlier plan, so this is its first plan.

## Proposals

None to split, merge, or drop. If you would rather close I-0004 on the finding alone, without a guard, say so: T-0447 and T-0448 then drop, and T-0450 cites the commits above.
