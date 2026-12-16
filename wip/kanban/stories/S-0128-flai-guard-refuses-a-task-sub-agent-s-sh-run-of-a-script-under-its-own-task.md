---
id: S-0128
type: story
nature: improvement
title: flai guard refuses a task sub-agent's sh run of a script under its own task that holds git commands, even read-only ones, so the sub-agent cannot run its own test
status: backlog
owner: bytepunx
created: 2026-12-16T05:57:47Z
updated: 2026-12-16T08:40:59Z
transitions: []
tags: [workflow, upstream, scripts, testing]
topics: [workflow, delegation]
touches: [scripts/test.sh, scripts/lib-projects.sh, scripts/script-tests.test.sh, system-flow.yaml, scripts/README.md, design/conventions/delegation.md, design/issues/I-0108-flai-guard-refuses-a-task-sub-agent-s-sh-run-of-a-script-under-its-own-task.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: sum
  seconds: 0
  models: []
  strategic:
    - kind: planner
      seconds: 511
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 208
          output: 23756
          cache_read: 16024051
          cache_write: 243079
          cost: 6.557
    - kind: orchestrator
      seconds: 129
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 48
          output: 321
          cache_read: 1533526
          cache_write: 301491
          cost: 1.9706
draft: true
cost_of_delay:
  inputs:
    time_lost_per_cycle: 5m
    by: flai
    at: 2026-12-16T05:57:47Z
  value: 12.5
  by: planner-S-0128
  at: 2026-12-16T06:00:49Z
forecast:
  duration: 50m
  delivery: 2026-12-17T08:48:00Z
  basis: "Its own forecast of 50m; 17th in the pull order with an in-progress limit of 2, behind S-0107, S-0109, S-0111, S-0112, S-0118, S-0119, S-0121, S-0122, S-0124, S-0125, S-0130, S-0131, S-0132, S-0110, S-0114, S-0120, S-0123 and S-0126."
  by: flai
  at: 2026-12-16T08:40:59Z
---
# S-0128 flai guard refuses a task sub-agent's sh run of a script under its own task that holds git commands, even read-only ones, so the sub-agent cannot run its own test

## Goal

This story remediates [I-0108](../../../design/issues/I-0108-flai-guard-refuses-a-task-sub-agent-s-sh-run-of-a-script-under-its-own-task.md), "flai guard refuses a task sub-agent's sh run of a script under its own task that holds git commands, even read-only ones, so the sub-agent cannot run its own test". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0108 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0108 is closed with `flai issue close I-0108 --reason` saying what fixed it

## Tasks
- T-0539 The scripts tier finds and runs every script test, so flai test runs a new one without a list to edit
- T-0541 delegation.md's project additions tell a task sub-agent to test a new script with flai test, never sh
- T-0544 Record I-0108's guard defect in system-flow and close I-0108 as transferred, naming the mitigation

## Notes

Cost of delay inputs set by flai from I-0108. time_lost_per_cycle 5m: 5m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-16T05:25:45Z, 0 days before this story; under one cycle counts as one).

### Planning

The cause is in flai, not in this repository. `flai guard --help` (flai 1.122.8, `e45220b10`) says why:

- Under a sub-agent's rules the guard reads a script named to a shell, and refuses each git command in it that is not on its read list (ADR-0361). Only a script git tracks under `scripts/` passes unread.
- A task sub-agent's new script is untracked, and it may not `git add` it. So `sh` of its test (`git init` in a temporary folder) and of the script (`git for-each-ref`, `git cherry`, read-only but not on the list) are refused, as on S-0108's T-0447.
- `flai test` passes the guard, since the guard sees only its command line. On T-0447 it selected no tier for the new paths, because the manifest's `scripts` tier lists each script by name and `scripts/test.sh scripts` runs a fixed list.

D-0107 says a defect in flai is fixed in system-flow, and its issue here is closed as transferred. A story here that ships a mitigation is kept, as S-0089 and S-0079 were. The plan has both:

- The mitigation: the `scripts` tier selects every `scripts/*.sh` and runs every script test it finds, so a task sub-agent tests a new script with `flai test` on it and its test, never `sh`. The `delegation.md` project addition says so.
- The transfer: the guard defect is recorded as an issue in system-flow, with the operator's permission, and I-0108 is closed naming it and the mitigation.

The plan's thread asks the operator for that permission and for criterion 1's wording. The tasks assume the recommended answer.

Touches, and where each came from:

- `scripts/test.sh`, `scripts/lib-projects.sh`: from the layout. `test.sh scripts` holds the fixed list; the shared helpers live in `lib-projects.sh`.
- `scripts/script-tests.test.sh`: from criterion 1, the test that reproduces the cause: a new test file is found and run without being listed.
- `system-flow.yaml`: from the layout, the `scripts` tier's `paths`, as S-0108's 37243512 changed them.
- `scripts/README.md`: from the layout, which lists what `test.sh scripts` runs.
- `design/conventions/delegation.md`: from the design, its project additions, where a task sub-agent learns how to test a new script.
- I-0108's file and `design/issues/summary.md`: from criterion 2.
- `flai touches suggest` found no co-change above 5%. `integration/README.md` and `docs/contributors/index.md` came up, but neither names the `scripts` tier's list, so neither is a touch.
- No folder touch. No `after`: the story reads no other open story's output.

Figures:

- Forecast: `flai forecast` gave 35m from size 10. Raised to 50m for the write in system-flow's checkout and the scripts and markdown tiers at close-out. Delivery is flai's 2026-12-16T23:57Z plus the 15m.
- Cost of delay: `flai cod` gave 12.50 USD a week, from `time_lost_per_cycle` 5m at 150 USD an hour. It stands as computed. It may be low, since every untested script a sub-agent hands back costs the story's agent a test run and a fix, but the input is the operator's.
- No kluster run is planned, since the story changes no deployed path.
