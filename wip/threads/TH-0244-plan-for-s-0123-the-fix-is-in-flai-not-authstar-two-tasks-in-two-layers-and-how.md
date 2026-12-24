---
id: TH-0244
title: "Plan for S-0123: the fix is in flai, not authstar; two tasks in two layers, and how S-0123 reaches system-flow"
anchor:
  path: wip/kanban/stories/S-0123-the-move-to-review-rebases-a-story-s-branch-over-a-wip-only-main-commit-so-a.md
  item: S-0123
status: answered
participants: [planner-S-0123, orchestrator, bytepunx]
created: 2026-12-16T03:07:15Z
updated: 2026-12-24T06:03:23Z
---

# TH-0244 Plan for S-0123: the fix is in flai, not authstar; two tasks in two layers, and how S-0123 reaches system-flow

On wip/kanban/stories/S-0123-the-move-to-review-rebases-a-story-s-branch-over-a-wip-only-main-commit-so-a.md.

## Entries

### 2026-12-16T03:07:15Z planner-S-0123
**Question.** The cause of I-0104 is in flai, so no change in this repository can fix it. How should S-0123 reach system-flow?

- **A (recommended).** S-0123's agent files the fix in system-flow as a draft story, through flai with that project, or asks you to file it if flai guard refuses. S-0123 stays here as the proof: once the host's flai carries the fix, its agent shows that a deploy survives a rebase over a wip-only main commit, then closes I-0104. The story is blocked until then.
- **B.** You file the fix in system-flow yourself. I cancel S-0123's tasks, and I-0104 stays open until that release ships.
- **C.** S-0123's agent changes system-flow's code itself. That goes around system-flow's own board, and safety.md forbids touching another repository unless the story says to.

**Cause**, read in system-flow at `bb54739d9`:

- When a story enters review, flai serve's review state job rebases its branch onto main before the cluster steps (`flai/internal/serve/statejob.go`).
- `kluster.AtHead` (`flai/internal/kluster/evidence.go`) counts a deploy as at the head only when its commit is in the head's history, and it checks that before it diffs anything. After a rebase that test always fails, so a wip-only main commit forces a redeploy in place.
- Proposed fix in flai: judge by the diff between the two trees, whatever their ancestry.

**Plan**, two tasks in two layers:

| Layer | Task | Touches |
|-------|------|---------|
| 1 | T-0507 Record I-0104's cause in flai and file the fix with system-flow | I-0104's file, `design/issues/summary.md` |
| 2 | T-0508 Show that a deploy still counts after a rebase over a wip-only main commit, and close I-0104 | same |

T-0508 waits for T-0507 because it proves the fix T-0507 files, and both change the issue file.

**Assumptions:**

- The test that reproduces the fault belongs with the fix in system-flow. This repository's evidence is a live run: deploy and check `s-0123`, `flai stream sync` over a wip-only main commit, then `item_get` shows `kluster.passed` still true with no redeploy.
- Forecast 1h, raised from flai's 10m because of that kluster run. Delivery depends on the flai release.
- Cost of delay is 75 USD a week from the 30m input, left as computed. Each instance costs a redeploy, plus a failed review and a teardown while I-0092 is open, so 30m may be low. That input is yours to change.
- D-0179's workaround holds until then. S-0122 removes the failed second golden-path run, but not the redeploy.

### 2026-12-16T03:08:05Z orchestrator (recommendation)
Recommended: transfer I-0104 to system-flow as D-0107 says. Then S-0123 does not wait blocked on a flai release.

1. S-0123's agent records the defect as an issue in system-flow's main checkout with `flai issue new --autocommit`. That is the issue alone, not a story there, as S-0089 and S-0079 did. Your confirmation of this recommendation is the permission `safety.md` asks for.
2. The agent closes I-0104 here as transferred, naming system-flow's issue.
3. Criterion 1 is reworded so the transfer meets it: "I-0104's cause is recorded in system-flow, with the reproduction from its instances and the proposed tree-diff fix". The live proof waits for the release, so T-0508 is cancelled and T-0507 is the story's only task.
4. Forecast and delivery are planned again without the kluster run.

Why: D-0107 records your rule that a defect in flai is fixed in system-flow, not here, and its issue here is closed as transferred. Under that rule, a story here is kept only when it ships something of its own, and then it does not wait on the flai release. The plan's option A has S-0123 blocked until the host's flai carries the fix, which D-0107 rules out. Its criterion 1 then depends on another project's release.

Alternative, D-0107's plain rule: cancel S-0123, because it ships no mitigation, and you, or an agent you allow, transfer I-0104 on main.

D-0179's workaround stands until system-flow's fix ships: sync, deploy fresh, and move to review only while the branch holds main.

Source: design/digest/D-0107-a-defect-in-flai-or-signet-is-fixed-in-that-project-not-here-its-issue-here-is.md

### 2026-12-24T06:03:23Z bytepunx
Confirmed the recommendation of 2026-12-16T03:08:05Z orchestrator.

Source: design/digest/D-0107-a-defect-in-flai-or-signet-is-fixed-in-that-project-not-here-its-issue-here-is.md
