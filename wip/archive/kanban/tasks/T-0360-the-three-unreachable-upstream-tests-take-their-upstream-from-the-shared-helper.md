---
id: T-0360
type: task
nature: remediation
title: The three unreachable-upstream tests take their upstream from the shared helper instead of a freed port
status: done
parent: S-0085
owner: bytepunx
created: 2026-12-05T20:12:14Z
updated: 2026-12-06T09:25:07Z
transitions:
  - to: ready
    at: 2026-12-06T09:22:41Z
    by: agent-S-0085
  - to: in-progress
    at: 2026-12-06T09:22:41Z
    by: agent-S-0085
  - to: done
    at: 2026-12-06T09:25:07Z
    by: agent-S-0085
stream: S-0085
tags: [portcullis, testing]
touches: [portcullis/crates/authstar-proxy/tests/websocket_tests.rs, portcullis/crates/authstar-proxy/tests/integration_tests.rs, portcullis/crates/authstar-proxy/tests/webhook_tests.rs]
after: [T-0359]
usage:
  source: log
  seconds: 146
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 20
      output: 3840
      cache_read: 1153626
      cache_write: 34148
      cost: 0.5731
---
# T-0360 The three unreachable-upstream tests take their upstream from the shared helper instead of a freed port

## Work

This task waits for T-0359, whose helper in `tests/common/mod.rs` it calls.

In each of these tests, replace the bind, `local_addr`, and `drop` with `mod common;` and the helper. Keep the guard bound to a named variable, such as `_held`, not `_`, until the request has been answered:

| File | Test |
|---|---|
| `portcullis/crates/authstar-proxy/tests/websocket_tests.rs` | `answers_502_when_the_upstream_is_unreachable` |
| `portcullis/crates/authstar-proxy/tests/integration_tests.rs` | `upstream_unavailable_returns_502` |
| `portcullis/crates/authstar-proxy/tests/webhook_tests.rs` | `keep_unreachable_is_502` |

Each test keeps its assertions: 502, and the WebSocket test's `{"error":"upstream unavailable"}` body. Search the crate's tests for any other bind-then-drop of `127.0.0.1:0` and move it to the helper too.

## Done when

- No test in `portcullis/crates/authstar-proxy/tests/` drops a listener to get a closed port, and `grep -n 'drop(' portcullis/crates/authstar-proxy/tests/*.rs` lists no such drop.
- The three tests pass, and `cargo test -p authstar-proxy` passes three runs in a row.
- `cargo clippy --workspace --all-targets -- -D warnings` passes, and `flai test` on the three files passes.

## Notes
