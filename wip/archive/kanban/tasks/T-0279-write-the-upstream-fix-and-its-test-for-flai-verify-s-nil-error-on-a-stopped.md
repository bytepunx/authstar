---
id: T-0279
type: task
nature: remediation
title: Write the upstream fix and its test for flai verify's nil error on a stopped run, as a patch for the operator
status: cancelled
parent: S-0035
owner: bytepunx
created: 2026-11-29T07:54:48Z
updated: 2026-11-29T08:09:26Z
transitions:
  - to: cancelled
    at: 2026-11-29T08:09:26Z
    by: alex
stream: S-0035
tags: [flai, tooling]
usage:
  source: sum
  seconds: 0
  models: []
  strategic:
    - kind: orchestrator
      seconds: 4
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 3
          output: 28
          cache_read: 86779
          cache_write: 12328
          cost: 0.1055
---
# T-0279 Write the upstream fix and its test for flai verify's nil error on a stopped run, as a patch for the operator

## Work

The panic is in flai, whose source is not in this repository: it lives in the operator's clone of system-flow, `~/git/bytepunx/system-flow`. Read it there, never write it.

The cause, read at flai 1.114.9 (commit d84790263), is in `flai/cmd/verify.go`, `(*app).verifyStory`:

- Line 400 sets `stopped = err != nil && ctx.Err() != nil` from the run's error.
- Line 410, `if recorded, err = a.recordNotes(worktree, rep); err != nil`, runs under `--record-issues`, which the close-out passes. It overwrites `err` with nil when the notes are recorded.
- Line 427, `case stopped:`, then calls `err.Error()` on that nil error and panics.

The same line was 314 at 854c06c64 (I-0036, S-0023's run) and 320 at 245623dbe (I-0044, S-0027's run).

Write the fix against system-flow's head as a patch in the worktree's scratch folder, `bin/S-0035/flai-verify-stopped-err.patch`. `bin/` is ignored, so nothing is committed. In the patch:

- `flai/cmd/verify.go`: keep `recordNotes`' error in a variable of its own, so the run's error stays what `case stopped:` reads.
- `flai/cmd/verify_test.go`: a case that stops a run whose notes are recorded and asserts that `verifyStory` returns the "the run was stopped before it finished" refusal without a panic. It must fail on 1.114.9's source and pass with the fix.

Apply the patch in a scratch copy, such as `git worktree add` of system-flow under the scratch folder, or a copy of its `flai` module, to run `go test ./cmd/ -run <the case>` there. Never commit to system-flow.

Then ask the operator, on a thread on S-0035, to apply the patch in system-flow and release flai. Name the patch's path, the cause, and the test's name and result. End the session until it is answered, as `work-management.md` says. It waits for no task: it is the first layer.

## Done when

- The patch exists at `bin/S-0035/flai-verify-stopped-err.patch` in the story's worktree.
- Its test fails against system-flow's head without the fix and passes with it, and the thread names both runs.
- A thread on S-0035 asks the operator to apply it and release flai.

## Notes

It touches no tracked path: the patch is scratch under the ignored `bin/`, as S-0034's node-flakes patch was (TH-0122).
- 2026-11-29T08:09:26Z: moved to cancelled: S-0035 cancelled: Transferred to the system-flow project at the operator's request on 2026-11-29: the defect is flai's. It is system-flow's I-0430 and draft story S-0861.
