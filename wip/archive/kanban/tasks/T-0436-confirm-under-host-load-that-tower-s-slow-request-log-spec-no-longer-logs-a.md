---
id: T-0436
type: task
nature: remediation
title: Confirm under host load that tower's slow-request-log spec no longer logs a /fast request as slow
status: done
parent: S-0104
owner: bytepunx
created: 2026-12-09T00:15:59Z
updated: 2026-12-16T02:47:32Z
transitions:
  - to: ready
    at: 2026-12-16T02:42:41Z
    by: agent-S-0104
  - to: in-progress
    at: 2026-12-16T02:42:41Z
    by: agent-S-0104
  - to: done
    at: 2026-12-16T02:47:32Z
    by: agent-S-0104
stream: S-0104
tags: [tower, tests]
usage:
  source: log
  seconds: 291
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 14
      output: 1652
      cache_read: 657051
      cache_write: 31208
      cost: 0.4142
---
# T-0436 Confirm under host load that tower's slow-request-log spec no longer logs a /fast request as slow

## Work

S-0097 (commit 93784043) moved `tower/spec/behavior/slow-request-log.spec.ts` onto vitest fake timers for `setTimeout`, `clearTimeout`, and `Date`, as D-0149 records. I-0081's only instance, at b82defc, ran before that commit. Confirm the fix holds:

- Check that the spec's "logs nothing for a request under the threshold" case runs on the fake clock and advances it with `vi.advanceTimersByTimeAsync`.
- Check that the real-clock `/loaded` case reproduces I-0081's cause and the fake-clock `/loaded` case logs nothing.
- Run the spec with `flai test tower/spec/behavior/slow-request-log.spec.ts` several times while the host is loaded, for example with a CPU-bound process running on every core. Record the runs and their results in the narrative.
- If a case that judges a fast request still fails under load, move it onto the fake clock as S-0097 did. Otherwise change nothing.

This task waits for no other task.

## Done when

- The spec passes in every run under host load, and the narrative records the runs.
- The spec has a case that reproduces I-0081's cause on the real clock and a case that shows the fix on the fake clock.
- Any case that failed under load now runs on the fake clock.

## Notes
