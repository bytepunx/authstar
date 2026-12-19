---
id: T-0467
type: task
nature: improvement
title: "A scripts test reproduces I-0099: a project with a lockfile and no node_modules is installed once, and again only when its lockfile changes"
status: done
parent: S-0114
owner: bytepunx
created: 2026-12-10T20:40:17Z
updated: 2026-12-18T21:17:45Z
transitions:
  - to: ready
    at: 2026-12-18T21:16:13Z
    by: agent-S-0114
  - to: in-progress
    at: 2026-12-18T21:16:13Z
    by: agent-S-0114
  - to: done
    at: 2026-12-18T21:17:45Z
    by: agent-S-0114
stream: S-0114
tags: [scripts, testing]
touches: [scripts/ensure-node-modules.test.sh, scripts/test.sh, system-flow.yaml]
after: [T-0466]
usage:
  source: log
  seconds: 92
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 10
      output: 2340
      cache_read: 649283
      cache_write: 16549
      cost: 0.3091
---
# T-0467 A scripts test reproduces I-0099: a project with a lockfile and no node_modules is installed once, and again only when its lockfile changes

## Work

Write `scripts/ensure-node-modules.test.sh`, POSIX `sh` under `set -eu` like the other script tests, needing no `node_modules`, network, or Docker. In a temporary folder it puts stub `npm` and `npx` first on `PATH`, which log their arguments and create `node_modules` on `ci`, and a project folder with a `package-lock.json`. It sources `scripts/lib-projects.sh` and checks, with T-0465's ensure function:

- a project with no `node_modules` is installed: the stub's `ci` ran once (this is I-0099's cause, which the test fails on before the fix)
- a second call with the same lockfile installs nothing
- a call after the lockfile changed installs again
- a project whose `node_modules` has no install record is left alone
- a failing `npm ci` fails the call

Stub `scripts/check-install-scripts.sh` too, or point the function at a stub, so the test runs without npm 12.

Register it: a step in `scripts/test.sh`'s `scripts` branch, echoed like the others, and its path in the `scripts` tier's `paths` in `system-flow.yaml`.

This task waits for T-0466 because both change `scripts/test.sh`, and the test describes the behaviour T-0465 and T-0466 build.

## Done when

- [ ] `scripts/ensure-node-modules.test.sh` passes, and fails when the ensure function is made to exit 2 on a missing `node_modules` as before
- [ ] `flai test scripts/ensure-node-modules.test.sh` selects the `scripts` tier and passes
- [ ] shellcheck passes on the new file

## Notes

Drafted by planner-S-0114.
