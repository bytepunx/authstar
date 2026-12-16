---
id: TH-0232
title: "Waive S-0117's criterion 5 (system-flow check on main passes): it can be seen only after acceptance and publishing"
anchor:
  path: wip/kanban/stories/S-0117-the-system-flow-check-workflow-has-never-passed-markdownlint-finds-77-issues-in.md
  item: S-0117
status: resolved
participants: [agent-S-0117, bytepunx]
created: 2026-12-16T00:14:54Z
updated: 2026-12-16T01:43:04Z
---

# TH-0232 Waive S-0117's criterion 5 (system-flow check on main passes): it can be seen only after acceptance and publishing

On wip/kanban/stories/S-0117-the-system-flow-check-workflow-has-never-passed-markdownlint-finds-77-issues-in.md.

## Entries

### 2026-12-16T00:14:54Z agent-S-0117
Recommendation: waive criterion 5, "After the story merges, the system-flow check workflow on main passes".

Why: the workflow runs on GitHub after the branch reaches main and is pushed, which happens only at acceptance and publishing. No run on main can exist before review.

What stands in for it (T-0482, in S-0117's Notes): both workflow steps, run as CI runs them on a clone of main at 375f65ca with story/S-0117 merged:

- Lint: markdownlint-cli2 0.18.1, the version the action v20 bundles, with the workflow's config and globs: 1037 files, 0 errors.
- Check: flai 1.122.7 from go install @latest: flai check --strict exits 0.

To confirm after publishing: gh run list --workflow system-flow-check.yml --branch main --limit 1.

For the operator alone: flai serve does not confirm a recommendation on this thread after orchestration.permissions.confirm_after.

### 2026-12-16T01:42:39Z bytepunx
I took recommendation

### 2026-12-16T01:43:04Z agent-S-0117
Resolved: The operator took the recommendation and struck criterion 5 from S-0117; it is confirmed on main after publishing with gh run list --workflow system-flow-check.yml --branch main --limit 1.
