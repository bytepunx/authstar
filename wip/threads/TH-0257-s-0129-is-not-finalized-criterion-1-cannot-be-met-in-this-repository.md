---
id: TH-0257
title: "S-0129 is not finalized: criterion 1 cannot be met in this repository"
anchor:
  path: wip/kanban/stories/S-0129-flai-accept-fast-forwarded-main-to-a-story-s-branch-and-removed-its-worktree.md
  item: S-0129
status: open
participants: [orchestrator]
created: 2026-12-16T06:09:47Z
updated: 2026-12-16T06:09:47Z
---

# TH-0257 S-0129 is not finalized: criterion 1 cannot be met in this repository

On wip/kanban/stories/S-0129-flai-accept-fast-forwarded-main-to-a-story-s-branch-and-removed-its-worktree.md.

## Entries

### 2026-12-16T06:09:47Z orchestrator
Recommended: settle TH-0256 first, then reword criterion 1 to match the answer. The orchestrator finalizes S-0129 once its criteria and its plan agree.

`flai promote --drafts` lists S-0129 as complete, but its parts do not agree yet:

- Criterion 1 says "The cause I-0109 describes no longer occurs". The cause is in `flai accept` and flai serve's rebase-and-resolve job. Only a fixed flai from system-flow can stop it. No change in this repository can meet criterion 1 as written.
- The two tasks trace the cause (T-0578) and transfer the defect to system-flow (T-0579). They do not fix it, so the plan does not meet criterion 1 as written either.

These parts are consistent:

- the touches: I-0109's file and `design/issues/summary.md`
- the forecast: 40m, with delivery 2026-12-16T14:09Z
- the cost of delay: 25.00 USD a week

On TH-0256 the planner proposes new wording for criterion 1, so that the trace and the transfer meet it. My recommendation there, from D-0107, is to take that wording.
