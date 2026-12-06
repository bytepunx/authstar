---
id: S-0080
type: story
nature: remediation
title: Two golden-path runs at once share fixed local ports, so one run's port-forwards reach the other's namespace and it fails with 403s
status: done
owner: bytepunx
created: 2026-12-05T19:35:56Z
updated: 2026-12-06T06:32:06Z
transitions:
  - to: ready
    at: 2026-12-05T20:13:48Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-06T05:23:22Z
    by: agent-S-0080
  - to: review
    at: 2026-12-06T05:38:46Z
    by: agent-S-0080
  - to: done
    at: 2026-12-06T06:32:06Z
    by: bytepunx
tags: [integration]
touches: [integration/scripts/lib.sh, integration/scripts/scenario-golden-path.sh, scripts/golden-path-port-forward.test.sh, scripts/test.sh, system-flow.yaml, scripts/README.md, integration/README.md, design/issues/I-0075-two-golden-path-runs-at-once-share-fixed-local-ports-so-one-run-s-port-forwards.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 930
  priced_by: harness
  turns:
    - day: 2026-12-06
      ceremony: 1
      work: 38
  models:
    - model: claude-opus-5-5
      input: 110
      output: 30830
      cache_read: 6966843
      cache_write: 181051
      cost: 3.3868
  strategic:
    - kind: planner
      seconds: 164
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 154
          output: 16407
          cache_read: 5960518
          cache_write: 251996
          cost: 3.2115
    - kind: orchestrator
      seconds: 54
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 41
          output: 267
          cache_read: 1341679
          cache_write: 213878
          cost: 1.6631
cost_of_delay:
  inputs:
    time_lost_per_cycle: 45m
    by: flai
    at: 2026-12-05T19:35:56Z
  value: 112.5
  by: planner-S-0080
  at: 2026-12-05T19:38:45Z
forecast:
  duration: 36m
  delivery: 2026-12-06T13:45:00Z
  basis: "Its own forecast of 36m; 1st in the pull order with an in-progress limit of 2, behind S-0076."
  by: flai
  at: 2026-12-06T05:23:18Z
finalized:
  by: bytepunx
  at: 2026-12-05T20:13:45Z
---
# S-0080 Two golden-path runs at once share fixed local ports, so one run's port-forwards reach the other's namespace and it fails with 403s

## Goal

This story remediates [I-0075](../../../design/issues/I-0075-two-golden-path-runs-at-once-share-fixed-local-ports-so-one-run-s-port-forwards.md), "Two golden-path runs at once share fixed local ports, so one run's port-forwards reach the other's namespace and it fails with 403s". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0075 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0075 is closed with `flai issue close I-0075 --reason` saying what fixed it

## Tasks
- T-0352 Move the golden path's port-forward helpers into integration/scripts/lib.sh so a test can source them
- T-0353 A test reproduces I-0075 without a cluster: a port another run holds is skipped, and only kubectl's own line counts as forwarding
- T-0354 Close I-0075, naming S-0071's fix and S-0080's test

## Notes

Cost of delay inputs set by flai from I-0075. time_lost_per_cycle 45m: 45m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-04T22:27:03Z, 0.9 days before this story; under one cycle counts as one).

### Planning

The fix is on main already. I-0075's only instance says S-0071 fixed it in fd2b8bb2, and `git branch --contains fd2b8bb2` lists main: `port_forward` in `integration/scripts/scenario-golden-path.sh` binds-tests each local port with `port_free`, moves to the next free one, and waits for kubectl's own `Forwarding from` line rather than any answer on the port. The proposed solution is that fix. What is left is the test criterion 1 asks for and the close of criterion 2. The helpers are inline in a script that runs the whole scenario, so a test needs them in a file it can source first.

Tasks, one layer each: T-0352 moves the helpers into `integration/scripts/lib.sh`; T-0353 (after T-0352) tests them with a fake kubectl and a listener holding the default port; T-0354 (after T-0353) closes I-0075.

Touches. `flai touches suggest` had nothing to start from, since the story declared none. All are files; no folder touch.

| Touch | Source | Why |
|-------|--------|-----|
| `integration/scripts/scenario-golden-path.sh` | design | I-0075's instance and fd2b8bb2 name it; T-0352 moves its helpers out |
| `integration/scripts/lib.sh` | layout | The scenario sources it already; T-0352 moves the helpers in |
| `scripts/golden-path-port-forward.test.sh` | layout | New test, named after `scripts/kluster-signet-forward.test.sh`, which tests a port-forward the same way |
| `scripts/test.sh` | layout | Its `harness` name runs the harness tests |
| `system-flow.yaml` | layout | The `harness` tier's `paths` must list the new test so `flai test` runs it |
| `scripts/README.md` | layout | Lists every script and test |
| `integration/README.md` | design | Its golden-path section describes the scenario's port-forwards |
| `design/issues/I-0075-…md` | design | Criterion 2 closes it |
| `design/issues/summary.md` | layout | `flai issue close` may change it |

Forecast: 36m, as `flai forecast` gave it once the touches were set (192 s per unit over 9 done remediation stories, size 11), delivery 2026-12-06T07:04:00Z. It stands: the fix exists, so the work is a move, one shell test, and a close.

Cost of delay: 112.50 USD a week, as `flai cod` gives it from the inputs (45m lost per 168h cycle at 150 USD an hour). It stands as the inputs give it. Since fd2b8bb2 is on main, the 45m recurs only if the fix regresses, so the inputs may overstate the delay; that is for the operator to judge, and the plan's thread says so.

No `after`: the story reads nothing an open story writes. S-0071, whose fix it tests, is done.
