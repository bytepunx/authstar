---
id: D-0177
title: "Waive S-0116's criterion 4 (main's CI rust job passes): it can be checked only after acceptance and publishing: take recommendation, I checked 4"
kind: answer
sources: [TH-0230, S-0116]
topics: [ci, rust, review, workflow, portcullis, all]
paths: [".github/workflows/ci.yml", ".github/workflows/system-flow-check.yml", portcullis/TESTING.md, docs/contributors/index.md]
date: 2026-12-15
status: active
absorbed_by: ""
asked_again: [TH-0232]
cited: []
---

# D-0177 Waive S-0116's criterion 4 (main's CI rust job passes): it can be checked only after acceptance and publishing: take recommendation, I checked 4

The operator, bytepunx, answered TH-0230 at 2026-12-15T23:59:07Z.

What was asked:

```text
Please waive S-0116's criterion 4: "After the story merges, the `rust` job of `CI` on main passes."
```

S-0116's agent gave the reason: "The `rust` job runs on GitHub Actions only when main is pushed, and main is pushed only when you publish after acceptance. A story branch has no CI run of its own." In its place, it ran the command CI's `rust` job runs, `cargo +1.100.1 clippy --workspace --all-targets -- -D warnings`, in `portcullis/`. Its recommendation: "waive criterion 4, then check the `rust` job on main's first CI run after publishing."

The answer:

```text
take recommendation, I checked 4
```

The operator ticked criterion 4 himself, and S-0116's agent resolved the thread. Its narrative's Decisions: "Criterion 4 (CI rust job passes on main) can only be verified after acceptance and publishing; left unticked."

So a criterion that only a CI run on main can show, after acceptance and publishing, cannot be met before review. The story's agent runs the same steps as CI runs them and asks the operator on a thread to waive the criterion, naming how to check main's run after publishing. S-0117 asked the same on TH-0232 for its criterion 5, the system-flow check workflow on main.

Source: TH-0230, S-0116 (`wip/archive/agents/S-0116.md` § Decisions).
