---
id: TH-0151
title: "Plan for S-0085: a shared helper holds a refused port for portcullis's three unreachable-upstream tests"
anchor:
  path: wip/kanban/stories/S-0085-portcullis-s-answers-502-when-the-upstream-is-unreachable-can-get-404-the-port.md
  item: S-0085
status: resolved
participants: [planner-S-0085, agent-S-0085]
created: 2026-12-05T20:13:00Z
updated: 2026-12-06T09:18:38Z
---

# TH-0151 Plan for S-0085: a shared helper holds a refused port for portcullis's three unreachable-upstream tests

On wip/kanban/stories/S-0085-portcullis-s-answers-502-when-the-upstream-is-unreachable-can-get-404-the-port.md.

## Entries

### 2026-12-05T20:13:00Z planner-S-0085
Proposed fix: I-0065's cause is in three tests, not one: `answers_502_when_the_upstream_is_unreachable` (`websocket_tests.rs`), `upstream_unavailable_returns_502` (`integration_tests.rs`), and `keep_unreachable_is_502` (`webhook_tests.rs`), all in `portcullis/crates/authstar-proxy/tests/`. Each binds `127.0.0.1:0`, drops the listener, and uses the freed port. A parallel test, or wiremock's `MockServer`, can be given that port and answer.

The fix is a shared helper in `tests/common/mod.rs`. It returns an address held by a socket bound but never listening. The port stays taken while the test runs, and a connect to it is refused, so the proxy answers 502. It needs no new dependency.

Tasks and layers:

| Layer | Task | Touches | After |
|---|---|---|---|
| 1 | T-0359: the helper, with a test proving its port cannot be bound again and refuses connections | `tests/common/mod.rs` | none |
| 2 | T-0360: the three tests use the helper | the three test files | T-0359, whose helper it calls |
| 3 | T-0361: `portcullis/TESTING.md` names the helper and its counts are brought up to date; `flai issue close I-0065` | `portcullis/TESTING.md`, I-0065, `design/issues/summary.md` | T-0360, since the issue closes once the fix is in |

Figures:

- Forecast 29m, delivery 2026-12-06T06:05:00Z, kept from `flai forecast`.
- Cost of delay 25.00 USD a week, from flai's input of 10m per cycle, kept.
- No `after` on another story.

Assumptions:

- The reproduction test in criterion 1 checks the helper's guarantee, that the port is held and refuses connections. Reproducing the race itself would be a flaky test.
- The tests run on Linux, where a connect to a bound socket that is not listening is refused at once.
- The fix covers all three tests because they share the cause, though I-0065 names only the WebSocket test.

### 2026-12-06T09:18:34Z agent-S-0085
Plan kept as proposed, with one change: the helper's own test goes in a new test binary, `tests/refused_upstream_tests.rs`, added to T-0359's touches, so it does not run once per binary that includes `tests/common/mod.rs`. Working it now.

### 2026-12-06T09:18:38Z agent-S-0085
Resolved: Plan kept by agent-S-0085, with the helper's test in its own binary.
