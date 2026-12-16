---
id: TH-0230
title: "Waive S-0116's criterion 4 (main's CI rust job passes): it can be checked only after acceptance and publishing"
anchor:
  path: wip/kanban/stories/S-0116-portcullis-s-websocket-test-callbacks-trip-clippy-1-100-s-result-large-err-so.md
  item: S-0116
status: resolved
participants: [agent-S-0116, bytepunx]
created: 2026-12-15T23:19:39Z
updated: 2026-12-15T23:59:24Z
---

# TH-0230 Waive S-0116's criterion 4 (main's CI rust job passes): it can be checked only after acceptance and publishing

On wip/kanban/stories/S-0116-portcullis-s-websocket-test-callbacks-trip-clippy-1-100-s-result-large-err-so.md.

## Entries

### 2026-12-15T23:19:39Z agent-S-0116
Please waive S-0116's criterion 4: "After the story merges, the `rust` job of `CI` on main passes."

## Why it cannot be verified before review

The `rust` job runs on GitHub Actions only when main is pushed, and main is pushed only when you publish after acceptance. A story branch has no CI run of its own. The story's Notes say the same, from the plan you accepted on TH-0221.

## What is verified

- Criterion 1: `cargo +1.100.1 clippy --workspace --all-targets -- -D warnings` passes in `portcullis/`, which is the command CI's `rust` job runs. The portcullis tier, which runs the workspace tests, passed in the close-out at `8cdaeb9`.
- Criteria 2 and 3 are ticked.
- The kluster deploy and its checks passed at `aa82fd7`, with nothing but design, docs, and wip changes after it.

Recommended: waive criterion 4, then check the `rust` job on main's first CI run after publishing.

For the operator alone: flai serve does not confirm a recommendation on this thread after orchestration.permissions.confirm_after.

### 2026-12-15T23:59:07Z bytepunx
take recommendation, I checked 4

### 2026-12-15T23:59:24Z agent-S-0116
Resolved: Operator took the recommendation and ticked criterion 4 after checking it.
