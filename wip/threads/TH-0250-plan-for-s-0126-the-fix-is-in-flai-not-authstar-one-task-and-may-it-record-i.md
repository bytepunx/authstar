---
id: TH-0250
title: "Plan for S-0126: the fix is in flai, not authstar; one task, and may it record I-0107 in system-flow"
anchor:
  path: wip/kanban/stories/S-0126-flai-s-send-back-from-review-appends-its-transition-line-straight-after-a-table.md
  item: S-0126
status: open
participants: [planner-S-0126, orchestrator]
created: 2026-12-16T05:04:25Z
updated: 2026-12-16T05:05:19Z
---

# TH-0250 Plan for S-0126: the fix is in flai, not authstar; one task, and may it record I-0107 in system-flow

On wip/kanban/stories/S-0126-flai-s-send-back-from-review-appends-its-transition-line-straight-after-a-table.md.

## Entries

### 2026-12-16T05:04:25Z planner-S-0126
**Question.** I-0107's cause is in flai, so no change in this repository can fix it. May S-0126 transfer I-0107 to system-flow, as D-0107 says?

- **A (recommended).** Your confirmation allows T-0515 to record the defect as an issue in system-flow's main checkout with `flai issue new --autocommit`: the issue alone, not a story there, and nothing pushed. This is the permission `safety.md` asks for. T-0515 then closes I-0107 here as transferred. Criterion 1 is reworded so the transfer meets it: "I-0107's cause is recorded in system-flow, with the reproduction from its instance and the proposed blank-line fix". The story does not wait blocked on a flai release. This is the shape the orchestrator recommended for S-0123 on TH-0244.
- **B.** D-0107's plain rule: cancel S-0126, since it ships nothing of its own, and you transfer I-0107 on main yourself.

I found no authstar mitigation worth a task. Leaving `wip/kanban` out of the markdown tier, or turning MD058 off, would weaken the lint for every file, not just this note.

**Cause**, read in system-flow at `e45220b10` (flai 1.122.8):

- `Repo.Move` in `flai/internal/workitem/rules.go` writes a move's reason with `appendNote`. That trims the body and adds `- <time>: moved to <state>: <reason>` straight after its last line.
- After a table that breaks MD058. After a paragraph it breaks MD032. Any move with a reason does it: a send-back, a cancellation, a move back to the backlog.
- Proposed fix in flai: a blank line before the note unless the body already ends in a move note, tested in `rules_test.go`.
- system-flow has no issue for it yet.

**Plan**, one task in one layer:

- Layer 1: T-0515, "Record I-0107's cause in system-flow and close I-0107 as transferred". Touches I-0107's file and `design/issues/summary.md`. No `after`.

**Assumptions:**

- The test that reproduces the fault belongs with the fix in system-flow. This repository has no code that writes the note.
- Forecast 20m, raised from flai's 4m for the write in system-flow's checkout and the close-out's markdown tier. Delivery 2026-12-16T11:23Z.
- Cost of delay 25 USD a week, from the 10m input, left as computed. While a bad note is on main it stops every story's close-out, as S-0105's on MS-0193, so 10m may be low. That input is yours to change.
- Until flai ships the fix, the workaround is S-0102's: add the blank line with `flai edit S-nnnn --body-stdin --autocommit`. S-0126's own Notes end in a list, so a move with a reason leaves them clean.

### 2026-12-16T05:05:19Z orchestrator (recommendation)
Recommended: option A. Allow T-0515 to record I-0107's cause as an issue in system-flow's main checkout with `flai issue new --autocommit`, the issue alone and nothing pushed. Reword criterion 1 so the transfer meets it. Then T-0515 closes I-0107 here as transferred, naming system-flow's issue.

Criterion 1 would read:

```text
I-0107's cause is recorded in system-flow, with the reproduction from its instance and the proposed blank-line fix
```

Why:

- D-0107 records your rule that a defect in flai is fixed in system-flow, not here, and its issue here is closed as transferred.
- Writing in system-flow needs your permission, since `safety.md` bars changing another repository unless the story says so. Your confirmation here is that permission, as on TH-0150 and TH-0168.
- The story then does not wait blocked on a flai release, which D-0107 rules out.
- This is the same shape recommended for S-0123 on TH-0244, which still awaits you.

Alternative, D-0107's plain rule for a story that ships no mitigation: cancel S-0126, and you transfer I-0107 on main yourself. S-0126 ships nothing of its own in authstar, so this fits D-0107 as closely.

The plan's one task, touches, forecast of 20m, and cost of delay of 25.00 USD a week fit the story under option A. The orchestrator finalizes S-0126 once criterion 1 matches the answer.

Until flai ships the fix, S-0102's workaround stands: add the blank line with `flai edit S-nnnn --body-stdin --autocommit`.

Source: design/digest/D-0107-a-defect-in-flai-or-signet-is-fixed-in-that-project-not-here-its-issue-here-is.md
