---
id: T-0541
type: task
nature: improvement
title: delegation.md's project additions tell a task sub-agent to test a new script with flai test, never sh
status: backlog
parent: S-0128
owner: bytepunx
created: 2026-12-16T06:01:13Z
updated: 2026-12-16T06:01:20Z
transitions: []
stream: S-0128
tags: [workflow, conventions]
touches: [design/conventions/delegation.md]
after: [T-0539]
---
# T-0541 delegation.md's project additions tell a task sub-agent to test a new script with flai test, never sh

## Work

Waits for T-0539, because the rule it writes names the `scripts` tier's finding of new tests, which T-0539 builds.

- Below the marker in `design/conventions/delegation.md`, under `## Project additions`, add a rule for a task sub-agent: test a new script under `scripts/` with `flai test` on the script and its test, never with `sh` or by running it. Say why: until flai is fixed, `flai guard` reads an untracked script named to a shell and refuses its git commands, even read-only ones (I-0108), and the `scripts` tier finds a new test on its own.
- Say that a new test named `scripts/<name>.test.sh` or `scripts/test-<name>.sh` is found, and one under another name is not.
- Change nothing above the marker.

## Done when

- The rule is under `## Project additions` and the baseline above the marker is unchanged.
- `flai test design/conventions/delegation.md` passes the markdown tier.

## Notes

Drafted by planner-S-0128. When system-flow fixes the guard, the rule can go; I-0108's closing reason names the system-flow issue to watch.
