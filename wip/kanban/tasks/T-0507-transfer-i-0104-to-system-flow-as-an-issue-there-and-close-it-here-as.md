---
id: T-0507
type: task
nature: remediation
title: Transfer I-0104 to system-flow as an issue there, and close it here as transferred
status: backlog
parent: S-0123
owner: bytepunx
created: 2026-12-16T03:06:08Z
updated: 2026-12-24T06:04:42Z
transitions: []
stream: S-0123
tags: [kluster, workflow, upstream]
touches: [design/issues/I-0104-the-move-to-review-rebases-a-story-s-branch-over-a-wip-only-main-commit-so-a.md, design/issues/summary.md]
usage:
  source: sum
  seconds: 0
  models: []
  strategic:
    - kind: orchestrator
      seconds: 9
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 4
          output: 23
          cache_read: 124204
          cache_write: 24080
          cost: 0.1586
---
# T-0507 Transfer I-0104 to system-flow as an issue there, and close it here as transferred

## Work

The cause is in flai, not in this repository. On TH-0244 the operator confirmed the transfer D-0107 prescribes: the issue alone in system-flow, no story there, and S-0123 does not wait on a flai release. That confirmation is the permission `safety.md` asks for before writing to system-flow.

1. Confirm the cause against system-flow's main as it stands:
   - flai serve's state job for the review state rebases the story's branch onto main when the story enters review, before its cluster steps (system-flow `flai/internal/serve/statejob.go`).
   - `kluster.AtHead` (system-flow `flai/internal/kluster/evidence.go`) counts a recorded deploy as at the head only when its commit is in the head's history, and tests that before it diffs the trees. A rebase puts the deployed commit out of that history, so even a wip-only main commit makes flai serve redeploy in place.
   - Proposed fix in flai: judge by the diff between the deployed commit's tree and the head's tree, whatever their ancestry.
2. In system-flow's main checkout, record the defect with `flai issue new --autocommit`, giving the cause, the reproduction from I-0104's instances, and the tree-diff fix. Write URLs in backticks (D-0183). That commits only the issue file and `summary.md` there, and pushes nothing.
3. Write the cause and the system-flow issue's ID and commit into I-0104's file here.
4. Close I-0104 with `flai issue close I-0104 --reason`, saying it was transferred to system-flow as its issue, carrying its instances, because the defect is in flai.

Waits for nothing: it is the story's only open task.

## Done when

- system-flow has an issue recording the cause, the reproduction, and the tree-diff fix, committed on its main branch and not pushed.
- I-0104's file names the two places in flai, the proposed fix, and the system-flow issue, and I-0104 is closed as transferred.
- `design/issues/summary.md` agrees with I-0104's file.

## Notes
