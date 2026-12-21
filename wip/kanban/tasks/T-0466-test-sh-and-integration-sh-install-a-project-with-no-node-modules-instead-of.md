---
id: T-0466
type: task
nature: improvement
title: test.sh and integration.sh install a project with no node_modules instead of exiting 2
status: done
parent: S-0114
owner: bytepunx
created: 2026-12-10T20:40:10Z
updated: 2026-12-18T21:16:07Z
transitions:
  - to: ready
    at: 2026-12-18T21:15:56Z
    by: agent-S-0114
  - to: in-progress
    at: 2026-12-18T21:15:56Z
    by: agent-S-0114
  - to: done
    at: 2026-12-18T21:16:07Z
    by: agent-S-0114
stream: S-0114
tags: [scripts, testing]
touches: [scripts/test.sh, scripts/integration.sh]
after: [T-0465]
usage:
  source: log
  seconds: 11
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 4
      output: 903
      cache_read: 264846
      cache_write: 11106
      cost: 0.1599
---
# T-0466 test.sh and integration.sh install a project with no node_modules instead of exiting 2

## Work

In `scripts/test.sh`'s npm branch and in `scripts/integration.sh`'s loop, replace the stop "`<project>` has no node_modules; run make install" (exit 2) with a call to T-0465's ensure function for the project, then run its `npm test` or `npm run test:integration` as before. An install that fails still fails the tier, with the install's own message.

Update each script's header comment to say a tier installs a project it finds with no `node_modules`, or with a changed lockfile.

This task waits for T-0465 because it calls the function T-0465 adds to `scripts/lib-projects.sh`.

## Done when

- [ ] in a worktree with no `chart/hook/node_modules`, `scripts/test.sh chart/hook` installs it and runs its tests, where it stopped before
- [ ] `scripts/integration.sh <project>` does the same for a project with no `node_modules`
- [ ] shellcheck passes on both files

## Notes

Drafted by planner-S-0114.
