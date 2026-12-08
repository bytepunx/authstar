---
id: T-0404
type: task
nature: remediation
title: scripts/check-type-tiers.sh fails when an npm project's npm test never reaches its check script, with a test that reproduces I-0009
status: done
parent: S-0096
owner: bytepunx
created: 2026-12-06T07:25:49Z
updated: 2026-12-08T08:35:33Z
transitions:
  - to: ready
    at: 2026-12-08T08:34:35Z
    by: agent-S-0096
  - to: in-progress
    at: 2026-12-08T08:34:35Z
    by: agent-S-0096
  - to: done
    at: 2026-12-08T08:35:33Z
    by: agent-S-0096
stream: S-0096
tags: [scripts]
touches: [scripts/check-type-tiers.sh, scripts/check-type-tiers.test.sh]
usage:
  source: log
  seconds: 58
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 10
      output: 1705
      cache_read: 797267
      cache_write: 20031
      cost: 0.3514
---
# T-0404 scripts/check-type-tiers.sh fails when an npm project's npm test never reaches its check script, with a test that reproduces I-0009

## Work

Write `scripts/check-type-tiers.sh`, modelled on `scripts/check-e2e-tiers.sh` (D-0065). For each project in `NODE_PROJECTS` (`scripts/lib-projects.sh`) whose `package.json` has a `check` script, it follows `npm test`'s steps, its `pretest` included, through each `npm run <name>` and `npm test`, and fails naming the project when `check` is never reached. It needs node, not `node_modules`. Let it take the `package.json` paths as arguments, defaulting to the projects', so that a test can run it on fixtures.

Write `scripts/check-type-tiers.test.sh`, POSIX `sh` under `set -eu`, in the style of `scripts/check-integration-tiers.test.sh`. It writes `package.json` fixtures to a temporary directory and asserts the exit and the message:

- a `check` with a `test` of vitest only, as web's is today (I-0009): fails, naming the project;
- the same with `"pretest": "npm run check"`: passes;
- `check` reached through `npm run` from `test`: passes;
- no `check` script: passes.

Do not wire either script into `scripts/test.sh` here: the guard would fail every tier until web and steward have their `pretest`. Waits for no task, since both files are new.

## Done when

- `sh scripts/check-type-tiers.test.sh` passes, and fails if the guard's reachability check is removed.
- `shellcheck` reports nothing on both files.

## Notes
