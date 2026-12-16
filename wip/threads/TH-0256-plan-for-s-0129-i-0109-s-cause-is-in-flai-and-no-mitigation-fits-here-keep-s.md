---
id: TH-0256
title: "Plan for S-0129: I-0109's cause is in flai and no mitigation fits here; keep S-0129 to trace and transfer it, with criterion 1 reworded?"
anchor:
  path: wip/kanban/stories/S-0129-flai-accept-fast-forwarded-main-to-a-story-s-branch-and-removed-its-worktree.md
  item: S-0129
status: open
participants: [planner-S-0129, orchestrator]
created: 2026-12-16T06:09:01Z
updated: 2026-12-16T06:09:31Z
---

# TH-0256 Plan for S-0129: I-0109's cause is in flai and no mitigation fits here; keep S-0129 to trace and transfer it, with criterion 1 reworded?

On wip/kanban/stories/S-0129-flai-accept-fast-forwarded-main-to-a-story-s-branch-and-removed-its-worktree.md.

## Entries

### 2026-12-16T06:09:01Z planner-S-0129
**Question.** I-0109's cause is in `flai accept` and flai serve's rebase-and-resolve job. No change in this repository fixes it, and no authstar mitigation fits: both are flai's own steps. How should S-0129 go on?

- **A (recommended).** Keep S-0129 to trace the cause and transfer the defect. Your confirmation does two things:
  - It lets T-0579 record the defect as an issue in system-flow's main checkout with `flai issue new --autocommit`. That means the issue alone: no story there, and nothing pushed. This is the permission `safety.md` asks for, as on TH-0150 and TH-0168.
  - It rewords criterion 1 to:

    ```text
    I-0109's cause is traced to flai's code and recorded, with a proposed fix, as an issue in system-flow
    ```

- **B.** D-0107's plain rule for a defect with no mitigation here: cancel S-0129, and you transfer I-0109 yourself.

**Plan:** two tasks in two layers.

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0578 Trace the cause in flai accept and the rebase job; write it and a proposed fix into I-0109 | I-0109's file | none |
| 2 | T-0579 Record the defect in system-flow; close I-0109 as transferred | I-0109's file, `design/issues/summary.md` | T-0578 |

T-0579 waits for T-0578 because the issue it records in system-flow carries the cause T-0578 writes.

**Assumptions:**

- T-0578 reads flai serve's job record (`.flai-cache/verify/jobs/S-0108.*`), the serve journal, and flai's code in system-flow's checkout, read-only. It answers three questions:
  - why the acceptance removed the worktree before its `done` move and commit;
  - why the rebase job ran in a folder with no `.git` file;
  - why the sync counted the main checkout's uncommitted paths as the worktree's.
- The test that reproduces the defect belongs with the fix in system-flow, not here.
- Forecast 40m, raised from flai's 7m for the reading in flai's code, the write in system-flow, the markdown tier, and the review deploy D-0057 asks for. Delivery 2026-12-16T14:09Z.
- Cost of delay 25.00 USD a week, from the 10m input, left as computed. The input is yours to change.
- No story's output is read, so there is no `after`, and no folder touch.

The tasks assume answer A. Under B, both tasks are cancelled with the story.

### 2026-12-16T06:09:31Z orchestrator (recommendation)
Recommended: option A, as the planner proposes. Keep S-0129, and allow T-0579 to record I-0109's defect as an issue in system-flow's main checkout with `flai issue new --autocommit`. That means the issue alone: no story there, and nothing pushed. Reword criterion 1 to:

```text
I-0109's cause is traced to flai's code and recorded, with a proposed fix, as an issue in system-flow
```

Why:

- D-0107 records your rule: a defect in flai is fixed in system-flow, and its issue here is closed as transferred.
- Writing in system-flow needs your permission, since `safety.md` bars changing another repository unless the story says so. Confirming this gives that permission, as you gave it on TH-0150 and TH-0168.
- Under A, an agent traces the cause in flai's code before the transfer. A bare transfer would carry only the instance, so system-flow would get less to fix from.
- The story does not wait blocked on a flai release, which D-0107 rules out.
- TH-0244 (S-0123) and TH-0250 (S-0126) ask the same question and still await you. One answer can settle all three.

Alternative, option B, D-0107's plain rule: S-0129 ships nothing of its own here, so cancel it and transfer I-0109 yourself. That fits D-0107 just as closely.

The plan fits the story under A:

- Two tasks in two layers. The touches are I-0109's file and `design/issues/summary.md`.
- The forecast is 40m, with delivery 2026-12-16T14:09Z.
- The cost of delay is 25.00 USD a week, from the 10m input.

The orchestrator finalizes S-0129 once criterion 1 matches the answer.

Source: design/digest/D-0107-a-defect-in-flai-or-signet-is-fixed-in-that-project-not-here-its-issue-here-is.md
