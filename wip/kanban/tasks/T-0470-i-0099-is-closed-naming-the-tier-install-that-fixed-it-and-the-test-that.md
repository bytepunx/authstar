---
id: T-0470
type: task
nature: improvement
title: I-0099 is closed, naming the tier install that fixed it and the test that reproduces it
status: done
parent: S-0114
owner: bytepunx
created: 2026-12-10T20:40:29Z
updated: 2026-12-18T21:28:25Z
transitions:
  - to: ready
    at: 2026-12-18T21:28:14Z
    by: agent-S-0114
  - to: in-progress
    at: 2026-12-18T21:28:15Z
    by: agent-S-0114
  - to: done
    at: 2026-12-18T21:28:25Z
    by: agent-S-0114
stream: S-0114
tags: [issues]
touches: [design/issues/I-0099-a-story-s-worktree-starts-with-no-node-modules-so-its-close-out-stops-at-the.md, design/issues/summary.md]
after: [T-0467, T-0469]
usage:
  source: log
  seconds: 10
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 5
      output: 1106
      cache_read: 324360
      cache_write: 13601
      cost: 0.1958
---
# T-0470 I-0099 is closed, naming the tier install that fixed it and the test that reproduces it

## Work

Close I-0099 with `flai issue close I-0099 --reason "<reason>"`. The reason says that `scripts/test.sh` and `scripts/integration.sh` now install a project with no `node_modules`, or with a changed lockfile, through the step `scripts/install.sh` shares from `scripts/lib-projects.sh`, and that `scripts/ensure-node-modules.test.sh` reproduces the cause. `flai issue close` rewrites `design/issues/summary.md` itself; do not edit either file by hand.

This task waits for T-0467 and T-0469 because the reason names the test T-0467 writes, and the issue closes only once the fix is documented.

## Done when

- [ ] I-0099's `status` is closed, with the reason above
- [ ] `design/issues/summary.md` no longer lists I-0099 as open
- [ ] `flai check --strict` passes

## Notes

Drafted by planner-S-0114. D-0044 tells agents to run `make install` in a fresh worktree; once this story is accepted that advice is out of date, which is the curator's to absorb or edit, not this task's.
