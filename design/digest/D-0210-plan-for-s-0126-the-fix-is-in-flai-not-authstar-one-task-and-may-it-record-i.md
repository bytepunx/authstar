---
id: D-0210
title: "Plan for S-0126: the fix is in flai, not authstar; one task, and may it record I-0107 in system-flow: Recommended: option A"
kind: answer
sources: [TH-0250]
topics: [review, workflow, all]
paths: [design/issues/I-0107-flai-s-send-back-from-review-appends-its-transition-line-straight-after-a-table.md, design/issues/summary.md]
date: 2026-12-24
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0210 Plan for S-0126: the fix is in flai, not authstar; one task, and may it record I-0107 in system-flow: Recommended: option A

The operator, bytepunx, answered TH-0250 at 2026-12-24T06:02:45Z.

What was asked:

```text
**Question.** I-0107's cause is in flai, so no change in this repository can fix it. May S-0126 transfer I-0107 to system-flow, as D-0107 says?
```

The answer:

````text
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
````

Source: TH-0250.
