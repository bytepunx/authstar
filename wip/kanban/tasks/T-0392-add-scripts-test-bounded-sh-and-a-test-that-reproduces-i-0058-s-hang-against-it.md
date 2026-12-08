---
id: T-0392
type: task
nature: remediation
title: Add scripts/test-bounded.sh and a test that reproduces I-0058's hang against it
status: done
parent: S-0093
owner: bytepunx
created: 2026-12-06T07:24:56Z
updated: 2026-12-07T22:50:12Z
transitions:
  - to: ready
    at: 2026-12-07T22:44:02Z
    by: agent-S-0093
  - to: in-progress
    at: 2026-12-07T22:44:02Z
    by: agent-S-0093
  - to: done
    at: 2026-12-07T22:50:12Z
    by: agent-S-0093
stream: S-0093
tags: [scripts, harness, testing]
touches: [scripts/test-bounded.sh, scripts/test-bounded.test.sh]
usage:
  source: log
  seconds: 370
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 29
      output: 5813
      cache_read: 2379888
      cache_write: 28831
      cost: 0.8147
---
# T-0392 Add scripts/test-bounded.sh and a test that reproduces I-0058's hang against it

## Work

First layer: it waits for no task.

- Write `scripts/test-bounded.test.sh` first, POSIX `sh` under `set -eu`. In a temporary folder it writes a throwaway `node:test` file whose test starts a loopback server and never closes it, as S-0058's WebSocket test did, and a second file whose test awaits a promise that never settles. It runs each through `scripts/test-bounded.sh` with a limit of a few seconds and fails unless each run exits non-zero within the limit plus a margin, and the output names the file, and for the second the test, and the limit. A third case runs a passing file and checks it exits 0. `TEST_BOUNDED_SCRIPT` runs it against another copy, so plain `node --test` with no bound shows the hang it reproduces.
- Write `scripts/test-bounded.sh <seconds> <command...>`: runs the command, and when the limit passes stops it and its children, prints one line naming the command and the limit to stderr, and exits non-zero (124, as `timeout` does). Use coreutils `timeout` with `--kill-after`, or a POSIX fallback where it is missing. When the command is `node --test`, pass `--test-timeout` a little under the limit, so a test that waits forever fails with its own name before the outer bound fires.
- Record in the story narrative's `## Decisions` the flags chosen and why, and what `node --test` (v24) reports for each fixture.

## Done when

- `sh scripts/test-bounded.test.sh` passes, and fails when `TEST_BOUNDED_SCRIPT` points at a copy that runs the command with no bound.
- Neither file leaves a process or a listening port behind once it ends.

## Notes
