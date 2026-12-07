---
id: S-0085
type: story
nature: remediation
title: "portcullis's answers_502_when_the_upstream_is_unreachable can get 404: the port it frees can be taken by a parallel test's server"
status: done
owner: bytepunx
created: 2026-12-05T20:09:34Z
updated: 2026-12-07T01:32:01Z
transitions:
  - to: ready
    at: 2026-12-06T07:23:49Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-06T09:17:54Z
    by: agent-S-0085
  - to: review
    at: 2026-12-06T09:27:33Z
    by: agent-S-0085
  - to: done
    at: 2026-12-07T01:32:01Z
    by: alex
tags: [portcullis, testing]
topics: [testing]
touches: [portcullis/crates/authstar-proxy/tests/common/mod.rs, portcullis/crates/authstar-proxy/tests/websocket_tests.rs, portcullis/crates/authstar-proxy/tests/integration_tests.rs, portcullis/crates/authstar-proxy/tests/webhook_tests.rs, portcullis/TESTING.md, design/issues/I-0065-portcullis-s-answers-502-when-the-upstream-is-unreachable-can-get-404-the-port.md, design/issues/summary.md, portcullis/crates/authstar-proxy/tests/refused_upstream_tests.rs]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 587
  priced_by: harness
  turns:
    - day: 2026-12-06
      ceremony: 2
      work: 29
  models:
    - model: claude-opus-5-5
      input: 96
      output: 18241
      cache_read: 5480647
      cache_write: 162232
      cost: 2.7227
  strategic:
    - kind: planner
      seconds: 19
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 45
          output: 2788
          cache_read: 2230400
          cache_write: 44325
          cost: 1.0632
    - kind: orchestrator
      seconds: 62
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 37
          output: 257
          cache_read: 1133147
          cache_write: 209274
          cost: 1.4352
cost_of_delay:
  inputs:
    time_lost_per_cycle: 10m
    by: flai
    at: 2026-12-05T20:09:34Z
  value: 25
  by: planner-S-0085
  at: 2026-12-05T20:12:40Z
forecast:
  duration: 29m
  delivery: 2026-12-06T15:40:00Z
  basis: "Its own forecast of 29m; 2nd in the pull order with an in-progress limit of 2, behind S-0083 and S-0084."
  by: flai
  at: 2026-12-06T08:08:01Z
finalized:
  by: bytepunx
  at: 2026-12-06T07:22:49Z
---
# S-0085 portcullis's answers_502_when_the_upstream_is_unreachable can get 404: the port it frees can be taken by a parallel test's server

## Goal

This story remediates [I-0065](../../../design/issues/I-0065-portcullis-s-answers-502-when-the-upstream-is-unreachable-can-get-404-the-port.md), "portcullis's answers_502_when_the_upstream_is_unreachable can get 404: the port it frees can be taken by a parallel test's server". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0065 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0065 is closed with `flai issue close I-0065 --reason` saying what fixed it

## Tasks
- T-0359 A shared test helper gives an upstream address that refuses connections and holds its port so no parallel test can take it
- T-0360 The three unreachable-upstream tests take their upstream from the shared helper instead of a freed port
- T-0361 portcullis/TESTING.md names the refused-upstream helper, and I-0065 is closed with what fixed it

## Notes

Cost of delay inputs set by flai from I-0065. time_lost_per_cycle 10m: 10m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-02T17:30:52Z, 3.1 days before this story; under one cycle counts as one).

### Planning

Proposed fix, from I-0065's one instance and the code: three tests in `portcullis/crates/authstar-proxy/tests/` share the cause, not one. They are `answers_502_when_the_upstream_is_unreachable` in `websocket_tests.rs`, `upstream_unavailable_returns_502` in `integration_tests.rs`, and `keep_unreachable_is_502` in `webhook_tests.rs`. Each binds `127.0.0.1:0`, drops the listener, and uses the freed port. A shared helper in `tests/common/mod.rs` gives each an address whose port stays bound, through a socket bound but never listening, and so refuses connections. While the test runs, no parallel bind can be given that port. This needs no new dependency: tokio's `full` feature already gives `TcpSocket`. Of the issue's other options, a reserved unroutable address risks a timeout (504) rather than a refusal, and serial tests leave the race open across wiremock's servers.

Touches, all files:

| Touch | Source |
|---|---|
| `portcullis/crates/authstar-proxy/tests/websocket_tests.rs` | design: I-0065 names the test at line 435 |
| `portcullis/crates/authstar-proxy/tests/integration_tests.rs`, `portcullis/crates/authstar-proxy/tests/webhook_tests.rs` | layout: the same bind-then-drop pattern, found by grep |
| `portcullis/crates/authstar-proxy/tests/common/mod.rs` | layout: the new shared helper, a file no test binary has yet |
| `portcullis/TESTING.md` | co-change (2 of 14 commits on the three test files) and the documentation convention: it lists the tests and their counts |
| `design/issues/I-0065-…md`, `design/issues/summary.md` | criterion 2: `flai issue close` writes both |

`flai touches suggest` listed source files under `src/` and `Cargo.toml` as co-changes. None is kept: the fix is test-only and adds no dependency.

Figures:

- Forecast 29m, delivery 2026-12-06T06:05:00Z, as `flai forecast` gives them with the seven touches. Kept: the change is small, but the portcullis tier's close-out, with its 62-second WebSocket test, is in that median.
- Cost of delay 25.00 USD a week, as `flai cod` works it out from flai's input of 10m lost per 168h cycle at 150 USD an hour. Kept: one occurrence so far. Each one stops the close-out of any story whose paths select the portcullis tier, as S-0054's did.

No `after`: the story reads no other story's output.
