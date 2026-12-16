---
id: T-0507
type: task
nature: research
title: Record I-0104's cause in flai and file the fix with system-flow
status: backlog
parent: S-0123
owner: bytepunx
created: 2026-12-16T03:06:08Z
updated: 2026-12-16T03:06:08Z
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
# T-0507 Record I-0104's cause in flai and file the fix with system-flow

## Work

The cause is in flai, not in this repository. Confirm it against the flai the host runs, and record it in I-0104's file:

- flai serve's state job for the review state rebases the story's branch onto main when the story enters review, before its cluster steps (system-flow `flai/internal/serve/statejob.go`).
- `kluster.AtHead` (system-flow `flai/internal/kluster/evidence.go`) counts a recorded deploy as at the head only when its commit is in the head's history. A rebase puts the deployed commit out of that history, so the deploy no longer counts, even when the diff between the two trees is only under `design/`, `docs/`, or `wip/`. flai serve then redeploys in place.
- Proposed fix in flai: judge by the diff between the deployed commit's tree and the head's tree, whatever their ancestry. What a deploy builds is a tree, not a history.

Then file the fix where the operator's answer on the plan's thread says: a draft story in the system-flow project, or a request to the operator to file it. Name the item in I-0104's file.

Waits for nothing.

## Done when

- I-0104's file names the two places in flai, the proposed fix, and the system-flow item that carries the fix.
- `design/issues/summary.md` agrees with I-0104's file.

## Notes
