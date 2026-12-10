---
id: S-0116
type: story
nature: remediation
title: portcullis's WebSocket test callbacks trip clippy 1.100's result_large_err, so main's CI rust job has failed since 2026-11-28
status: backlog
owner: alex
created: 2026-12-10T23:23:32Z
updated: 2026-12-10T23:23:32Z
transitions: []
tags: [portcullis]
topics: [ci, rust]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
draft: true
---
# S-0116 portcullis's WebSocket test callbacks trip clippy 1.100's result_large_err, so main's CI rust job has failed since 2026-11-28

## Goal

Main's `CI` workflow has been red on every push since 2026-11-28. Its `rust` job runs `cargo clippy --workspace --all-targets -- -D warnings` in `portcullis/` on `dtolnay/rust-toolchain@stable`, now Rust 1.100.1. That clippy reports `result_large_err` on two WebSocket handshake callbacks in `crates/authstar-proxy/tests/websocket_tests.rs` (lines 226 and 840): `the Err-variant returned from this closure is very large ... at least 136 bytes`. The closures' type is fixed by tungstenite's `Callback` trait, whose error is `ErrorResponse` (`http::Response<Option<String>>`), so clippy's suggestion to box it cannot be followed. Because the job fails, `rust-client` and `publish` never run.

Developers' machines do not catch it: a default `stable` toolchain older than 1.100 (here clippy 0.1.93) does not report the lint. Reproduced locally with `cargo +1.100.1 clippy --workspace --all-targets -- -D warnings`. A trial with `#[allow(clippy::result_large_err)]` on each of the two `let callback` statements passed under 1.100.1.

Make the `rust` job pass again.

## Acceptance criteria
- [ ] `cargo +1.100.1 clippy --workspace --all-targets -- -D warnings` in `portcullis/` passes, and `cargo test --workspace` still passes.
- [ ] The lint is silenced only where tungstenite fixes the error type: an `allow` scoped to each of the two callbacks, each with a comment saying why. There is no crate-wide or workspace-wide allow.
- [ ] `portcullis/TESTING.md`, or the contributors' docs where the Rust toolchain is described, says that CI lints with the latest stable clippy and that a local stable toolchain should be kept current (`rustup update stable`).
- [ ] After the story merges, the `rust` job of `CI` on main passes.

## Tasks

## Notes

Found on 2026-12-10 while troubleshooting main's failing build: CI run 48386303991 (job `rust`, step `cargo clippy`). The markdownlint failure of the `system-flow check` workflow is a separate story.
