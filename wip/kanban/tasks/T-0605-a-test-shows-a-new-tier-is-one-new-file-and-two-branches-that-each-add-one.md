---
id: T-0605
type: task
nature: remediation
title: A test shows a new tier is one new file, and two branches that each add one rebase with no conflict
status: backlog
parent: S-0146
owner: bytepunx
created: 2026-12-23T03:32:01Z
updated: 2026-12-23T03:32:01Z
transitions: []
stream: S-0146
tags: [scripts, testing]
touches: [scripts/tier-scripts.test.sh, scripts/tiers/scripts.sh]
after: [T-0604]
---
# T-0605 A test shows a new tier is one new file, and two branches that each add one rebase with no conflict

## Work

Waits for T-0604, which writes the tier scripts and the lookup this test exercises.

- Write `scripts/tier-scripts.test.sh`, POSIX `sh` under `set -eu`, needing no Docker and no `node_modules`. In a temporary copy of `scripts/test.sh`, `scripts/lib-projects.sh`, and stub checks, with an empty `NODE_PROJECTS`:
  - a tier script dropped into `scripts/tiers/` is run by `scripts/test.sh <its project>` and by `scripts/test.sh` with no argument, with no other file changed;
  - `scripts/test.sh` with no argument runs `harness` and `scripts` first;
  - an unknown project exits 2 and the message names the dropped-in project;
  - a failing tier script fails the run.
- In a temporary git repository holding that copy, make two branches from one commit that each add a different tier script, rebase one onto the other, and fail unless the rebase ends with no conflict and `git diff` shows no line of `scripts/test.sh` changed on either branch.
- If S-0128 has not landed, add the test to the `scripts` tier's list in `scripts/tiers/scripts.sh`; if it has, its discovery runs the test and `scripts/tiers/scripts.sh` stays as it is.

## Done when

- `scripts/tier-scripts.test.sh` passes, and fails when run against a copy of `scripts/test.sh` with today's `elif` chain, which it cannot pass a dropped-in tier through.
- `scripts/test.sh scripts` runs it.
- `sh -n` and `shellcheck` pass on it.

## Notes

Drafted by planner-S-0146. The file name is the plan's assumption; T-0606 names it in `system-flow.yaml` and T-0607 in `scripts/README.md`.
