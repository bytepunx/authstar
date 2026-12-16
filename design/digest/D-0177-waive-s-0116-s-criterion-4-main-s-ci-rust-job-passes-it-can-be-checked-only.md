---
id: D-0177
title: "Waive S-0116's criterion 4 (main's CI rust job passes): it can be checked only after acceptance and publishing: take recommendation, I checked 4"
kind: answer
sources: [TH-0230, S-0116, TH-0232, S-0117]
topics: [ci, rust, review, workflow, portcullis, documentation, tooling, all]
paths: [".github/workflows/ci.yml", ".github/workflows/system-flow-check.yml", portcullis/TESTING.md, docs/contributors/index.md, scripts/lint-md.sh, scripts/lint-md.markdownlint-cli2.yaml]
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

S-0117 asked the same on TH-0232 for its criterion 5, "After the story merges, the system-flow check workflow on main passes": "the workflow runs on GitHub after the branch reaches main and is pushed, which happens only at acceptance and publishing. No run on main can exist before review." In its place (T-0482, in S-0117's Notes) it ran both workflow steps as CI runs them, on a clone of main at 375f65ca with `story/S-0117` merged:

- Lint: markdownlint-cli2 0.18.1, the version the action v20 bundles, with the workflow's config and globs: 1037 files, 0 errors.
- Check: flai 1.122.7 from `go install @latest`: `flai check --strict` exits 0.

It named the check after publishing: `gh run list --workflow system-flow-check.yml --branch main --limit 1`. The operator, bytepunx, answered at 2026-12-16T01:42:39Z: "I took recommendation".

So a criterion that only a GitHub workflow run on main can show, after acceptance and publishing, cannot be met before review: CI's `rust` job, the system-flow check, or any other. The story's agent runs the workflow's own steps, at the versions the workflow uses, on main with its branch merged, and asks the operator on a thread to waive the criterion, naming how to check main's run after publishing. The operator has taken that recommendation each time.

Source: TH-0230, S-0116 (`wip/archive/agents/S-0116.md` § Decisions), TH-0232, S-0117.
