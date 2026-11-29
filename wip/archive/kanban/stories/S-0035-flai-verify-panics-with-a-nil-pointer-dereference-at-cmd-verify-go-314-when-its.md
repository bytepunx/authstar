---
id: S-0035
type: story
nature: remediation
title: "flai verify panics with a nil pointer dereference at cmd/verify.go:314 when its close-out job is interrupted"
status: cancelled
owner: bytepunx
created: 2026-11-15T07:27:56Z
updated: 2026-11-29T08:09:26Z
transitions:
  - to: cancelled
    at: 2026-11-29T08:09:26Z
    by: alex
tags: []
topics: [tooling]
touches: [design/issues/I-0036-flai-verify-panics-with-a-nil-pointer-dereference-at-cmd-verify-go-314-when-its.md, design/issues/I-0044-flai-verify-panics-with-a-nil-pointer-dereference-when-its-close-out-job-is.md, design/issues/summary.md]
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
      seconds: 277
      estimated: true
      models:
        - model: claude-haiku-5-5
          input: 10
          output: 3659
          cache_read: 103375
          cache_write: 39122
          cost: 0.0078
        - model: claude-opus-5-5
          input: 68
          output: 19603
          cache_read: 3328200
          cache_write: 130926
          cost: 2.1054
    - kind: orchestrator
      seconds: 35
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 26
          output: 250
          cache_read: 761714
          cache_write: 106031
          cost: 0.9238
draft: true
cost_of_delay:
  inputs:
    time_lost_per_cycle: 8m
    by: flai
    at: 2026-11-15T07:27:56Z
  value: 20
  by: planner-S-0035
  at: 2026-11-29T07:55:37Z
forecast:
  duration: 1h15m
  delivery: 2026-11-30T12:00:00Z
  basis: "Planner's estimate over flai's 6m: a Go patch and test written and run against system-flow in scratch, one stopped flai verify, and two issue closes, after the operator releases the fixed flai."
  by: planner-S-0035
  at: 2026-11-29T07:55:37Z
---
# S-0035 flai verify panics with a nil pointer dereference at cmd/verify.go:314 when its close-out job is interrupted

## Goal

This story remediates [I-0036](../../../design/issues/I-0036-flai-verify-panics-with-a-nil-pointer-dereference-at-cmd-verify-go-314-when-its.md), "flai verify panics with a nil pointer dereference at cmd/verify.go:314 when its close-out job is interrupted". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0036 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0036 is closed with `flai issue close I-0036 --reason` saying what fixed it

## Tasks
- T-0279 Write the upstream fix and its test for flai verify's nil error on a stopped run, as a patch for the operator
- T-0280 Reproduce a stopped flai verify on the released fix and close I-0036
- T-0281 Close I-0044, the same panic at verify.go:320, by the same fix

## Notes

Cost of delay inputs set by flai from I-0036. time_lost_per_cycle 8m: 8m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-14T18:19:15Z, 0.5 days before this story; under one cycle counts as one).

### Planning

The cause, read in the operator's clone of system-flow at flai 1.114.9 (commit d84790263): in `flai/cmd/verify.go`, `(*app).verifyStory` sets `stopped` from the run's error (line 400). Under `--record-issues`, which the close-out passes, `recorded, err = a.recordNotes(...)` (line 410) then overwrites that error with nil. `case stopped:` (line 427) calls `err.Error()` on it and panics. The same statement was line 314 at 854c06c64 (I-0036) and line 320 at 245623dbe (I-0044). No upstream issue records it, and `flai/cmd/verify_test.go` has no stopped-run case. The fix is upstream: T-0279 writes it as a patch for the operator to apply and release, as S-0034 did for node-flakes (TH-0122). T-0280 and T-0281 then prove it here and close the issues.

Touches:

- `design/issues/I-0036-…md`: design. The goal names it, and criterion 2 closes it (T-0280).
- `design/issues/I-0044-…md`: design. It is the same panic, S-0027's run; T-0281 closes it if the operator folds S-0044 in.
- `design/issues/summary.md`: layout. `flai issue close` rewrites it.

`flai touches suggest` listed nothing: the story declared no touches. No folder touch is kept. No path of system-flow is a touch: nothing there is committed from this story.

Figures:

- Forecast 1h15m, against flai's 6m. flai sized it from 2 criteria and no touches. The work is a Go patch and its test, built and run in a scratch copy of system-flow, one stopped `flai verify`, and two issue closes. Delivery 2026-11-30T12:00:00Z, past flai's 09:06Z today, since T-0280 waits for the operator to release the fixed flai.
- Cost of delay 20 USD a week, flai's figure from the inputs: 8m lost per 168h cycle at 150 USD an hour. It stands. I-0044 records a second 10m occurrence under S-0044. If S-0044 is folded in, the operator may raise `time_lost_per_cycle`; the inputs are theirs.

No `after`: S-0035 reads no other story's output.
- 2026-11-29T08:09:26Z: moved to cancelled: Transferred to the system-flow project at the operator's request on 2026-11-29: the defect is flai's. It is system-flow's I-0430 and draft story S-0861.
