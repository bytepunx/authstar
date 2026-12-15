---
id: T-0473
type: task
nature: remediation
title: "Scope an allow of clippy::result_large_err to each of the two WebSocket handshake callbacks"
status: done
parent: S-0116
owner: bytepunx
created: 2026-12-10T23:24:53Z
updated: 2026-12-11T07:01:05Z
transitions:
  - to: ready
    at: 2026-12-11T06:55:54Z
    by: agent-S-0116
  - to: in-progress
    at: 2026-12-11T06:55:54Z
    by: agent-S-0116
  - to: done
    at: 2026-12-11T07:01:05Z
    by: agent-S-0116
stream: S-0116
tags: [portcullis]
touches: [portcullis/crates/authstar-proxy/tests/websocket_tests.rs]
usage:
  source: log
  seconds: 311
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 12
      output: 1897
      cache_read: 877277
      cache_write: 28064
      cost: 0.4363
---
# T-0473 Scope an allow of clippy::result_large_err to each of the two WebSocket handshake callbacks

## Work

In `portcullis/crates/authstar-proxy/tests/websocket_tests.rs`, put `#[allow(clippy::result_large_err)]` on each of the two `let callback = move |req: &WsRequest, ...|` statements: the one in `websocket_upstream` and the one in `authorization_recording_echo_upstream` (lines 226 and 840 on main). Above each, write a one-line comment saying why: tungstenite's `Callback` trait fixes the error type as `ErrorResponse` (`http::Response<Option<String>>`), so it cannot be boxed. Add no crate-wide, module-wide, or workspace-wide allow, and no `clippy.toml` threshold.

Then, in `portcullis/`, run `cargo +1.100.1 clippy --workspace --all-targets -- -D warnings` and `cargo test --workspace`. If 1.100.1 reports anything else, fix it here only when it is in this file; otherwise record it with `flai issue new` and say so in the narrative.

Waits for nothing: it is the code change, and the docs task changes other files.

## Done when

- [ ] Each of the two callbacks carries its own `#[allow(clippy::result_large_err)]` with a comment naming tungstenite's fixed `ErrorResponse`.
- [ ] `grep -rn "result_large_err" portcullis --include=*.rs --include=*.toml` lists those two lines and no other.
- [ ] `cargo +1.100.1 clippy --workspace --all-targets -- -D warnings` and `cargo test --workspace` pass in `portcullis/`.

## Notes

The 1.100.1 toolchain is installed on the host (`rustup toolchain list`).
