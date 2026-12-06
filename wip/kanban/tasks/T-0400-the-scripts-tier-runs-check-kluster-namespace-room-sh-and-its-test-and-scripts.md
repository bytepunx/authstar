---
id: T-0400
type: task
nature: improvement
title: The scripts tier runs check-kluster-namespace-room.sh and its test, and scripts/README.md lists them
status: backlog
parent: S-0092
owner: bytepunx
created: 2026-12-06T07:25:34Z
updated: 2026-12-06T07:25:53Z
transitions: []
stream: S-0092
tags: [kluster, scripts, testing]
touches: [scripts/test.sh, scripts/README.md, system-flow.yaml]
after: [T-0398]
---
# T-0400 The scripts tier runs check-kluster-namespace-room.sh and its test, and scripts/README.md lists them

## Work

Wire T-0398's check into the scripts tier. It waits for T-0398 because it runs the two scripts T-0398 writes.

- `scripts/test.sh` runs `sh scripts/check-kluster-namespace-room.sh` before the projects, beside `check-e2e-tiers.sh` and `check-integration-tiers.sh`, and `sh scripts/check-kluster-namespace-room.test.sh` under the `scripts` name, beside `check-integration-tiers.test.sh`.
- `scripts/README.md` gets a row for each of the two scripts, in the form of the `check-integration-tiers.sh` rows, and its `test.sh` row names the new test and the check.
- The scripts tier's `paths` in `system-flow.yaml` gain `scripts/check-kluster-namespace-room.sh` and `scripts/check-kluster-namespace-room.test.sh`, so that `flai test` selects the tier when they change. The story's agent writes this with `flai manifest set`, never by hand and never in a task sub-agent (D-0139), and runs `flai check --strict` after it.

## Done when

- `flai test scripts/check-kluster-namespace-room.sh` runs the scripts tier, and it passes.
- `scripts/test.sh scripts` runs the check and its test.
- `scripts/README.md` lists both scripts, and `flai check --strict` is clean.

## Notes

Drafted by the planner. Layer 2, with T-0402.
