---
id: T-0508
type: task
nature: remediation
title: Show that a deploy still counts after a rebase over a wip-only main commit, and close I-0104
status: backlog
parent: S-0123
owner: bytepunx
created: 2026-12-16T03:06:17Z
updated: 2026-12-16T03:06:17Z
transitions: []
stream: S-0123
tags: [kluster, workflow]
touches: [design/issues/I-0104-the-move-to-review-rebases-a-story-s-branch-over-a-wip-only-main-commit-so-a.md, design/issues/summary.md]
after: [T-0507]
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
          cache_read: 124203
          cache_write: 24080
          cost: 0.1586
---
# T-0508 Show that a deploy still counts after a rebase over a wip-only main commit, and close I-0104

## Work

Waits for T-0507, which files the fix in flai that this task proves. It touches the same issue file.

1. Check that the host's flai carries the fix T-0507 filed: its release notes, or the system-flow item done. If it does not, block the story with `flai block`, naming the system-flow item, and end. `flai serve` starts the story again when it is unblocked.
2. Commit everything, then ask for a deploy and checks of `s-0123` at the branch's head with `kluster_deploy` and `kluster_checks`. Note the commit.
3. Once main holds a commit the branch lacks that changes only `wip/`, rebase onto it with `flai stream sync`. flai writes such commits often. Do not sync over a commit that changes code: that deploy rightly stops counting.
4. Read S-0123 with `item_get`. The fix holds when `kluster.passed` is still true at the new head, with no redeploy in `flai kluster deployments`.
5. Record the two commits and what `item_get` showed in I-0104's file. Close the issue with `flai issue close I-0104 --reason`, naming the flai release and the system-flow item that fixed it.

This repository has no code to test the fault: the test that reproduces it belongs with the fix in system-flow. Steps 2 to 4 are this repository's evidence.

## Done when

- After a rebase over a wip-only main commit, `item_get` shows S-0123's deploy and checks passed at the head, and nothing redeployed `s-0123`.
- I-0104 is closed with a reason that names the fix, and `design/issues/summary.md` agrees.

## Notes
