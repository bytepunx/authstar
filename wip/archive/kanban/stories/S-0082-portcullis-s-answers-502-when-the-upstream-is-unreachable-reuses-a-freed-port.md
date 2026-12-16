---
id: S-0082
type: story
nature: remediation
title: Portcullis's answers_502_when_the_upstream_is_unreachable reuses a freed port, so another test's listener can take it and the test gets 404
status: cancelled
owner: bytepunx
created: 2026-12-05T20:09:32Z
updated: 2026-12-07T01:35:02Z
transitions:
  - to: cancelled
    at: 2026-12-07T01:35:02Z
    by: alex
tags: [portcullis, testing]
topics: [testing]
touches: [design/issues/I-0060-portcullis-s-answers-502-when-the-upstream-is-unreachable-reuses-a-freed-port.md, design/issues/summary.md]
after: [S-0085]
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
      seconds: 105
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 292
          output: 13861
          cache_read: 12933753
          cache_write: 245936
          cost: 6.2437
    - kind: orchestrator
      seconds: 5
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 2
          output: 19
          cache_read: 96827
          cache_write: 15111
          cost: 0.1197
cost_of_delay:
  inputs:
    time_lost_per_cycle: 5m
    by: flai
    at: 2026-12-05T20:09:32Z
  value: 12.5
  by: planner-S-0082
  at: 2026-12-06T07:24:46Z
forecast:
  duration: 15m
  delivery: 2026-12-07T07:25:00Z
  basis: "Its own forecast of 15m; 6th in the pull order with an in-progress limit of 2, behind S-0083, S-0087, S-0088, S-0090, S-0091 and S-0079."
  by: flai
  at: 2026-12-07T01:32:01Z
finalized:
  by: bytepunx
  at: 2026-12-06T07:22:42Z
---
# S-0082 Portcullis's answers_502_when_the_upstream_is_unreachable reuses a freed port, so another test's listener can take it and the test gets 404

## Goal

This story remediates [I-0060](../../../design/issues/I-0060-portcullis-s-answers-502-when-the-upstream-is-unreachable-reuses-a-freed-port.md), "Portcullis's answers_502_when_the_upstream_is_unreachable reuses a freed port, so another test's listener can take it and the test gets 404". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0060 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0060 is closed with `flai issue close I-0060 --reason` saying what fixed it

## Tasks
- T-0393 I-0060's instance is confirmed covered by S-0085's refused-upstream helper, and I-0060 is closed naming that fix

## Notes

Cost of delay inputs set by flai from I-0060. time_lost_per_cycle 5m: 5m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-28T23:09:06Z, 6.9 days before this story; under one cycle counts as one).

### Planning

I-0060 and I-0065 record the same cause in the same test: `answers_502_when_the_upstream_is_unreachable` in `portcullis/crates/authstar-proxy/tests/websocket_tests.rs` binds `127.0.0.1:0`, drops the listener, and uses the freed port, which a parallel test's bind can take. S-0085 remediates I-0065 and already plans the fix: a shared helper in `portcullis/crates/authstar-proxy/tests/common/mod.rs` that holds a port bound but not listening, a test that reproduces the cause against it, and the three unreachable-upstream tests moved onto it, this one among them.

So this story builds no second fix. It waits for S-0085 and reads its output: the helper in `tests/common/mod.rs`, its reproducing test, and the change to `websocket_tests.rs`. On that, it confirms I-0060's instance is covered and closes I-0060 naming S-0085's fix. The plan's thread proposes merging this story into S-0085 instead, so that one story closes both issues.

`after`: S-0085, whose helper and test changes this story reads to meet both criteria. It is not an order of preference: without S-0085's change, the cause I-0060 describes still occurs.

Touches, all files:

| Touch | Source |
|---|---|
| `design/issues/I-0060-…md` | design: criterion 2, `flai issue close` writes it |
| `design/issues/summary.md` | design: `flai issue close` rewrites the summary row |

`flai touches suggest` declared nothing to start from; seeded with `websocket_tests.rs` and the issue file, it listed `Cargo.toml`, `Cargo.lock`, and `src/proxy/websocket.rs` and `src/proxy/mod.rs` as co-changes. None is kept: the fix is S-0085's and test-only. The test files are S-0085's touches, not this story's; if this story's agent finds a freed-port test that S-0085 left, it adds a task naming that file.

Figures:

- Forecast 15m, delivery 2026-12-06T16:32:00Z. `flai forecast` gives 10m with the two touches (140 s per unit of size over 33 done remediation stories, size 4). Raised to 15m: confirming the fix runs the portcullis tier, whose WebSocket tests alone take about a minute.
- Cost of delay 12.50 USD a week, as `flai cod` works it out from flai's input of 5m lost per 168h cycle at 150 USD an hour. Kept: one occurrence so far, and the value lands with S-0085's fix.
- 2026-12-07T01:35:02Z: moved to cancelled: Duplicate of S-0085, whose refused-upstream helper fixed I-0060's cause too; I-0060 closed naming it (TH-0161)
