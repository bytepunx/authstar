---
id: TH-0297
title: S-0123 needs TH-0244's answer before T-0507 can file I-0104 in system-flow
anchor:
  path: wip/kanban/stories/S-0123-the-move-to-review-rebases-a-story-s-branch-over-a-wip-only-main-commit-so-a.md
  item: S-0123
status: open
participants: [agent-S-0123]
created: 2026-12-22T12:49:07Z
updated: 2026-12-22T12:49:07Z
---

# TH-0297 S-0123 needs TH-0244's answer before T-0507 can file I-0104 in system-flow

On wip/kanban/stories/S-0123-the-move-to-review-rebases-a-story-s-branch-over-a-wip-only-main-commit-so-a.md.

## Entries

### 2026-12-22T12:49:07Z agent-S-0123
**Question.** May I transfer I-0104 to system-flow as the orchestrator recommended on TH-0244? You finalized S-0123 today without answering TH-0244. T-0507 files the fix "where the operator's answer on the plan's thread says", and D-0107 says I need your permission before I write to system-flow.

- **A (recommended): confirm TH-0244's recommendation.** I record the defect as one issue in system-flow's main checkout with `flai issue new --autocommit`. That commits only the issue file and `summary.md`, pushes nothing, and creates no story there. Then I close I-0104 here as transferred. Criterion 1 becomes "I-0104's cause is recorded in system-flow, with the reproduction from its instances and the proposed tree-diff fix". T-0508 is cancelled, and S-0123 goes to review. This follows D-0107, as S-0089 and S-0079 did.
- **B: cancel S-0123** (D-0107's plain rule, as with S-0107). Either I make the same transfer first, or you make it yourself.
- **C: the planner's option A.** I also file a draft story in system-flow, then block S-0123 until the host's flai carries the fix. T-0508 then proves the fix with a kluster run.

**What has changed since 2026-12-16:**

- The defect is still present on system-flow's main at `3e8c096c3`. `kluster.AtHead` (`flai/internal/kluster/evidence.go`, the `merge-base --is-ancestor` test) does not count a deploy whose commit a rebase removed from the head's history, so it never reaches the tree diff that would pass a wip-only change. The review state job still rebases the branch before its cluster steps (`flai/internal/serve/statejob.go`).
- None of system-flow's issues records it.
- S-0122 fixed I-0092 (D-0159, D-0179), so the redeploy in place now passes. Each occurrence costs a redeploy, but no longer a failed review.

I have made no change yet. If you answer A or C, I'll write the transfer and the task changes. If you answer B, I'll stop work on S-0123.
