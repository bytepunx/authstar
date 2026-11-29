---
id: T-0280
type: task
nature: remediation
title: Reproduce a stopped flai verify on the released fix and close I-0036
status: cancelled
parent: S-0035
owner: bytepunx
created: 2026-11-29T07:54:59Z
updated: 2026-11-29T08:09:26Z
transitions:
  - to: cancelled
    at: 2026-11-29T08:09:26Z
    by: alex
stream: S-0035
tags: [flai, tooling]
touches: [design/issues/I-0036-flai-verify-panics-with-a-nil-pointer-dereference-at-cmd-verify-go-314-when-its.md, design/issues/summary.md]
after: [T-0279]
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
          output: 27
          cache_read: 86779
          cache_write: 12328
          cost: 0.1055
---
# T-0280 Reproduce a stopped flai verify on the released fix and close I-0036

## Work

It waits for T-0279: it needs the flai release that carries T-0279's patch, which the operator makes after T-0279's thread.

1. Check that the installed flai carries the fix: `flai version` names a release after 1.114.9, and its source in `~/git/bytepunx/system-flow` no longer reads `err.Error()` on the error `recordNotes` assigned. If it does not, ask again on T-0279's thread and end the session.
2. Reproduce the interruption in the story's worktree. Run `flai verify S-0035 --record-issues` under a signal once it is inside a tier, such as `timeout -s INT 90 flai verify S-0035 --record-issues`, which `verifyStory` takes as a stopped run, as flai serve's cancel of a close-out job is. Keep the output and the exit code.
3. Close the issue with `flai issue close I-0036 --commit --reason "<what fixed it>"`. Name the flai release and commit that fixed it, the cause in `flai/cmd/verify.go`, the upstream test's name, and the stopped run's last line and exit code.

The reproduction runs against flai, not against authstar's code, so no test fits in this repository: the test that reproduces the cause is the upstream case in `flai/cmd/verify_test.go` that T-0279 wrote.

## Done when

- A stopped `flai verify S-0035 --record-issues` prints its "stopped at ... (interrupted)" line and exits with flai verify's refusal code, with no panic in its output.
- I-0036 is closed, and its reason names the release, the cause, the test, and that run.

## Notes
- 2026-11-29T08:09:26Z: moved to cancelled: S-0035 cancelled: Transferred to the system-flow project at the operator's request on 2026-11-29: the defect is flai's. It is system-flow's I-0430 and draft story S-0861.
