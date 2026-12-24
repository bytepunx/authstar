---
id: D-0211
title: "Plan for S-0123: the fix is in flai, not authstar; two tasks in two layers, and how S-0123 reaches system-flow: Recommended: transfer I-0104 to system-flow as D-0107 says"
kind: answer
sources: [TH-0244]
topics: [kluster, review, workflow, all]
paths: [design/issues/I-0104-the-move-to-review-rebases-a-story-s-branch-over-a-wip-only-main-commit-so-a.md, design/issues/summary.md]
date: 2026-12-24
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0211 Plan for S-0123: the fix is in flai, not authstar; two tasks in two layers, and how S-0123 reaches system-flow: Recommended: transfer I-0104 to system-flow as D-0107 says

The operator, bytepunx, answered TH-0244 at 2026-12-24T06:03:23Z.

What was asked:

```text
**Question.** The cause of I-0104 is in flai, so no change in this repository can fix it. How should S-0123 reach system-flow?
```

The answer:

```text
Recommended: transfer I-0104 to system-flow as D-0107 says. Then S-0123 does not wait blocked on a flai release.

1. S-0123's agent records the defect as an issue in system-flow's main checkout with `flai issue new --autocommit`. That is the issue alone, not a story there, as S-0089 and S-0079 did. Your confirmation of this recommendation is the permission `safety.md` asks for.
2. The agent closes I-0104 here as transferred, naming system-flow's issue.
3. Criterion 1 is reworded so the transfer meets it: "I-0104's cause is recorded in system-flow, with the reproduction from its instances and the proposed tree-diff fix". The live proof waits for the release, so T-0508 is cancelled and T-0507 is the story's only task.
4. Forecast and delivery are planned again without the kluster run.

Why: D-0107 records your rule that a defect in flai is fixed in system-flow, not here, and its issue here is closed as transferred. Under that rule, a story here is kept only when it ships something of its own, and then it does not wait on the flai release. The plan's option A has S-0123 blocked until the host's flai carries the fix, which D-0107 rules out. Its criterion 1 then depends on another project's release.

Alternative, D-0107's plain rule: cancel S-0123, because it ships no mitigation, and you, or an agent you allow, transfer I-0104 on main.

D-0179's workaround stands until system-flow's fix ships: sync, deploy fresh, and move to review only while the branch holds main.

Source: design/digest/D-0107-a-defect-in-flai-or-signet-is-fixed-in-that-project-not-here-its-issue-here-is.md
```

Source: TH-0244.
