---
id: T-0359
type: task
nature: remediation
title: A shared test helper gives an upstream address that refuses connections and holds its port so no parallel test can take it
status: done
parent: S-0085
owner: bytepunx
created: 2026-12-05T20:11:58Z
updated: 2026-12-06T09:22:37Z
transitions:
  - to: ready
    at: 2026-12-06T09:18:36Z
    by: agent-S-0085
  - to: in-progress
    at: 2026-12-06T09:18:36Z
    by: agent-S-0085
  - to: done
    at: 2026-12-06T09:22:37Z
    by: agent-S-0085
stream: S-0085
tags: [portcullis, testing]
touches: [portcullis/crates/authstar-proxy/tests/common/mod.rs, portcullis/crates/authstar-proxy/tests/refused_upstream_tests.rs]
usage:
  source: log
  seconds: 241
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 21
      output: 4058
      cache_read: 1219213
      cache_write: 36090
      cost: 0.6057
---
# T-0359 A shared test helper gives an upstream address that refuses connections and holds its port so no parallel test can take it

## Work

I-0065's cause: three tests in `portcullis/crates/authstar-proxy/tests/` bind `127.0.0.1:0`, drop the listener, and use the freed port as an upstream they assume is closed. Those tests are `answers_502_when_the_upstream_is_unreachable` in `websocket_tests.rs`, `upstream_unavailable_returns_502` in `integration_tests.rs`, and `keep_unreachable_is_502` in `webhook_tests.rs`. The other tests in each binary bind `127.0.0.1:0` in parallel, including wiremock's `MockServer`, so one of them can be given the freed port and answer. In S-0054's close-out, the WebSocket test got 404 that way, not 502. This task waits for nothing.

Add `portcullis/crates/authstar-proxy/tests/common/mod.rs`, a module each test binary can include with `mod common;`. Give it one helper, such as `refused_upstream()`. It returns the address and a guard that the test keeps alive. While the guard lives, the port stays bound, so no other bind can be given it, and a connect to it is refused at once rather than accepted or left to time out. One way to do it: a `tokio::net::TcpSocket` (tokio's `full` feature is already a dependency) bound to `127.0.0.1:0` that never calls `listen`. On Linux, a connect to a bound socket that is not listening gets `ECONNREFUSED`. Keep the comment's reasoning from `integration_tests.rs`: a refusal, not a silent drop, is what yields 502 rather than 504. Mark the module so that `cargo clippy --all-targets -D warnings` passes in a binary that uses only part of it.

Reproduce the cause in a test in `common/mod.rs`, or in a test file that includes it. While the guard lives, binding the helper's port fails with `AddrInUse`, and a `TcpStream::connect` to it is refused. Do not test that a freed port can be bound again: that test would race the way I-0065 does.

## Done when

- `tests/common/mod.rs` gives an address that refuses connections and whose port stays bound while its guard lives.
- A test proves that the port cannot be bound again and that a connect to it is refused, and it passes.
- `cargo test -p authstar-proxy` and `cargo clippy --workspace --all-targets -- -D warnings` pass, and `flai test` on the file passes.

## Notes
