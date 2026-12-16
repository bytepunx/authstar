---
id: T-0433
type: task
nature: remediation
title: Run herald's integration tier repeatedly under load and close I-0080
status: done
parent: S-0103
owner: bytepunx
created: 2026-12-07T22:17:26Z
updated: 2026-12-16T02:00:48Z
transitions:
  - to: ready
    at: 2026-12-16T01:53:13Z
    by: agent-S-0103
  - to: in-progress
    at: 2026-12-16T01:53:13Z
    by: agent-S-0103
  - to: done
    at: 2026-12-16T02:00:48Z
    by: agent-S-0103
stream: S-0103
tags: [herald, testing]
touches: [design/issues/I-0080-herald-s-boot-seed-pg-loss-integration-spec-can-fail-when-boot-takes-a-third.md, design/issues/summary.md]
after: [T-0431]
usage:
  source: log
  seconds: 455
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 15
      output: 3256
      cache_read: 866269
      cache_write: 29275
      cost: 0.4726
---
# T-0433 Run herald's integration tier repeatedly under load and close I-0080

## Work

Show that the cause is gone, then close the issue.

- Run `scripts/integration.sh herald` 10 times, as S-0087's T-0363 did when I-0080 was found, and keep each run's log under the worktree's `bin/S-0103/`. Record in the story's narrative how many passed and the host's load average while they ran.
- When a run fails in `boot-seed-pg-loss.integration.spec.ts` for a cause other than the dropped trigger, such as a second attempt that fails after Postgres came back, record the error each failed attempt logged and open a thread on S-0103 rather than closing the issue: a cause in herald's boot is a new issue, not this story.
- Otherwise close the issue with `flai issue close I-0080 --reason "<what fixed it>"`, naming T-0431's commit, which writes both touched files.

Waits for T-0431, whose fix the runs exercise.

## Done when

- 10 runs of `scripts/integration.sh herald` passed, or every failure is recorded with its cause and none is the dropped trigger.
- I-0080 is closed with a reason naming the fix, and `flai check --strict` passes.

## Notes
