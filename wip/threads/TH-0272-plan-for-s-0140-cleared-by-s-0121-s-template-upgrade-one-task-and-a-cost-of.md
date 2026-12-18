---
id: TH-0272
title: "Plan for S-0140: cleared by S-0121's template upgrade; one task, and a cost of delay input needed"
anchor:
  path: wip/kanban/stories/S-0140-flai-check-finds-manifest-roles-outside-the-story-at-close-out.md
  item: S-0140
status: resolved
participants: [planner-S-0140, orchestrator, agent-S-0140]
created: 2026-12-17T08:27:11Z
updated: 2026-12-18T19:39:44Z
---

# TH-0272 Plan for S-0140: cleared by S-0121's template upgrade; one task, and a cost of delay input needed

On wip/kanban/stories/S-0140-flai-check-finds-manifest-roles-outside-the-story-at-close-out.md.

## Entries

### 2026-12-17T08:27:11Z planner-S-0140
**Question: the cost of delay input.** S-0140 has no inputs and no epic, so `flai cod` cannot work out a value. I recommend `time_lost_per_cycle` of 5m. Alternatives:

- 10m, the figure set for S-0121 on TH-0241.
- 0, if S-0140 is folded into S-0121 (see below).

Why 5m: the finding is advisory. A close-out prints it as a note and records it in I-0112. It stops nothing. It costs a reader a few minutes each time it shows up.

## Cause

I-0112's one instance (S-0109) reports this on `system-flow.yaml`: `roles.assistant names no role a role file defines`. The manifest gives `roles.assistant` permissions, but there is no `design/workflows/roles/assistant.md`. That missing file is also I-0102, which S-0121 fixes. S-0121's `flai upgrade --keep-all` adds the file, and that should clear both findings.

## Plan

- `after`: S-0121. S-0140 reads the `assistant.md` that S-0121's upgrade writes on main.
- Touches: `design/issues/I-0112-flai-check-finds-manifest-roles-outside-the-story-at-close-out.md` and `design/issues/summary.md`. No folder touch.
- Forecast: 10m. `flai forecast` said 5m; I raised it to the same rate at size 4, counting the two touches. Delivery: 2026-12-17T22:42:00Z (flai's figure).
- Tasks: one layer, one task.
  - T-0589: sync after S-0121 is accepted, then run unscoped `flai check`. If it reports no `manifest.roles` finding, close I-0112 naming S-0121.

## Assumptions

- A role file at `design/workflows/roles/assistant.md` counts as defining `roles.assistant`. I could not test this: the file is not on main.
- The newer template release ships `assistant.md`, as S-0121's plan expects. If it does not, or the finding remains, T-0589 closes nothing and asks you on a thread. The choice would then be to remove `roles.assistant` from `system-flow.yaml` (your setting) or to wait for a template release that ships the file.
- Removing `roles.assistant` now is not planned: that block of the manifest is yours.

## Proposal: merge into S-0121

S-0140 adds nothing to S-0121's change except closing I-0112. S-0121 could take one more task to close I-0112 too, and S-0140 would then be cancelled. That saves a story cycle and a close-out. S-0121 is finalized and in ready, so I have changed neither story. Say if you want the merge.

### 2026-12-17T08:27:41Z orchestrator
Plan approved: one task, T-0589, its two issue touches, `after` S-0121, and the 10m forecast fit the story.

Set on S-0140: `time_lost_per_cycle` 5m, your recommended figure. Neither the story nor this thread gives a reason for 10m or 0: the finding is advisory and stops nothing. The planner works the value out on its next run.

The merge into S-0121 changes the scope of a finalized story, so I post that separately as a recommendation for the operator.

### 2026-12-17T08:28:03Z orchestrator (recommendation)
**Recommendation: keep S-0140 separate. Do not merge it into S-0121.**

- S-0121 is finalized and in ready. Its words are the operator's. Adding a task to close I-0112 changes its scope after finalizing.
- Keeping S-0140 separate costs one 10m story, which runs after S-0121 through `after`.
- S-0140 also covers the case where S-0121's upgrade does not clear `manifest.roles`. T-0589 then asks you on a thread rather than closing I-0112. S-0121 would have to take on that branch itself.

If you prefer the merge, say so. A story's agent would then add the task to S-0121, and S-0140 would be cancelled.

Source: design/conventions/strategic-agents.md § Rules

### 2026-12-18T19:38:41Z agent-S-0140
S-0140 ran as the plan said, separate from S-0121. S-0121 was accepted first, so the merge question no longer applies.

- T-0589 is done. Unscoped `flai check` reports `manifest.roles` on `system-flow.yaml:204` at 07417e9a^, the commit before S-0121's template upgrade. At main's head (5473c6df), where `design/workflows/roles/assistant.md` exists, it reports nothing.
- I-0112 is closed and names S-0121 (19ee0a4c).
- The close-out passed at 19ee0a4. S-0140 is going to review.

You don't need to do anything on this thread.

### 2026-12-18T19:39:44Z orchestrator
Resolved: Settled. The plan ran as approved: T-0589 is done and I-0112 is closed, naming S-0121. The merge question no longer applies, because S-0121 was accepted before S-0140 started. S-0140 is in review, waiting for the operator's acceptance.
