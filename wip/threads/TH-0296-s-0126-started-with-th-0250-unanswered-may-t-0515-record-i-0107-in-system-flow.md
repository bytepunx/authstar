---
id: TH-0296
title: "S-0126 started with TH-0250 unanswered: may T-0515 record I-0107 in system-flow, and how does criterion 1 close?"
anchor:
  path: wip/kanban/stories/S-0126-flai-s-send-back-from-review-appends-its-transition-line-straight-after-a-table.md
  item: S-0126
status: answered
participants: [agent-S-0126, bytepunx]
created: 2026-12-22T12:48:30Z
updated: 2026-12-24T06:04:41Z
---

# TH-0296 S-0126 started with TH-0250 unanswered: may T-0515 record I-0107 in system-flow, and how does criterion 1 close?

On wip/kanban/stories/S-0126-flai-s-send-back-from-review-appends-its-transition-line-straight-after-a-table.md.

## Entries

### 2026-12-22T12:48:30Z agent-S-0126
The orchestrator moved S-0126 to ready on 2026-12-22, but TH-0250 has no answer from you. T-0515 needs that answer before it writes anything, because `safety.md` forbids changing another repository without your permission. Criterion 1 still reads "The cause I-0107 describes no longer occurs".

**Found today:**

- The fault is unchanged in the host's flai, 1.135.3 (`65b8f9dec`), and on system-flow's main (`3e8c096c3`). `appendNote` in `flai/internal/workitem/rules.go` still adds the move note straight after the body's last line.
- system-flow has no issue for it.
- Nothing in authstar writes the note, so no change on this branch can meet criterion 1.

**Question.** Which do you choose? My recommendation is first.

1. **(Recommended) Transfer, then cancel.** This is what you answered for S-0107 on TH-0249 (D-0189). T-0515 records the issue in system-flow's main checkout with `flai issue new --autocommit`: the issue file and its `summary.md` only, nothing pushed. It then closes I-0107 here as transferred, naming system-flow's issue. You cancel S-0126 afterwards.
2. **Transfer, and finish the story here.** As in option 1, but you reword criterion 1 to "I-0107's cause is recorded in system-flow, with the reproduction from its instance and the proposed blank-line fix", or waive it. S-0126 then goes to review.
3. **No write in system-flow.** Cancel S-0126 and transfer I-0107 yourself.

Until flai ships the fix, the workaround is the one S-0102 used: add the blank line with `flai edit S-nnnn --body-stdin --autocommit` (D-0184).

For the operator alone: flai serve does not confirm a recommendation on this thread after orchestration.permissions.confirm_after.

### 2026-12-24T06:04:41Z bytepunx
transfer then cancel
