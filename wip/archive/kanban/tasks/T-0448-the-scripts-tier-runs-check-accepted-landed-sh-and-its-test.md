---
id: T-0448
type: task
nature: remediation
title: The scripts tier runs check-accepted-landed.sh and its test
status: done
parent: S-0108
owner: bytepunx
created: 2026-12-09T00:17:43Z
updated: 2026-12-16T05:25:19Z
transitions:
  - to: ready
    at: 2026-12-16T05:23:45Z
    by: agent-S-0108
  - to: in-progress
    at: 2026-12-16T05:23:45Z
    by: agent-S-0108
  - to: done
    at: 2026-12-16T05:25:19Z
    by: agent-S-0108
stream: S-0108
tags: [scripts]
touches: [scripts/test.sh, system-flow.yaml, scripts/README.md]
after: [T-0447]
usage:
  source: log
  seconds: 94
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 11
      output: 1925
      cache_read: 691797
      cache_write: 13059
      cost: 0.2788
---
# T-0448 The scripts tier runs check-accepted-landed.sh and its test

## Work

Waits for T-0447, because it runs the two scripts T-0447 writes.

- In `scripts/test.sh`, run `scripts/check-accepted-landed.sh` with the other checks, after `check-integration-tiers.sh`, and run `scripts/check-accepted-landed.test.sh` under the `scripts` name, beside `check-integration-tiers.test.sh`.
- Add both scripts to the `scripts` tier's `paths` in `system-flow.yaml`, as `check-type-tiers.sh` and its test are, and run `flai check --strict`.
- Add one row per script to `scripts/README.md`, and name the test in `test.sh`'s row and the check in its "Runs … first" sentence.
- Run `scripts/check-accepted-landed.sh` in the story's worktree against the host's local story branches. If it fails on a done story, do not loosen the check to pass: record what it found in the story's narrative and ask on a thread on S-0108 whether that branch's work belongs on main.

## Done when

- `flai test scripts/check-accepted-landed.sh` selects the `scripts` tier and passes, and its output shows the new test ran.
- `scripts/check-accepted-landed.sh` passes on the host's local branches, or a thread on S-0108 names what it found.
- `scripts/README.md` lists both scripts.
- `flai check --strict` is clean.

## Notes
