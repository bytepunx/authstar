---
id: S-0116
type: story
nature: remediation
title: portcullis's WebSocket test callbacks trip clippy 1.100's result_large_err, so main's CI rust job has failed since 2026-11-28
status: ready
owner: alex
created: 2026-12-10T23:23:32Z
updated: 2026-12-11T00:49:52Z
transitions:
  - to: ready
    at: 2026-12-11T00:49:49Z
    by: alex
tags: [portcullis]
topics: [ci, rust]
touches: [portcullis/crates/authstar-proxy/tests/websocket_tests.rs, portcullis/TESTING.md, docs/contributors/index.md]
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
      seconds: 51
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 5
          output: 576
          cache_read: 239240
          cache_write: 4417
          cost: 0.0947
    - kind: orchestrator
      seconds: 54
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 42
          output: 286
          cache_read: 1442768
          cache_write: 207536
          cost: 1.7729
cost_of_delay:
  inputs:
    time_lost_per_cycle: 20m
    by: alex
    at: 2026-12-11T00:49:37Z
  value: 50
  by: alex
  at: 2026-12-11T00:49:44Z
forecast:
  duration: 30m
  delivery: 2026-12-11T03:14:00Z
  basis: "Its own forecast of 30m; 1st in the pull order with an in-progress limit of 2, behind S-0099 and S-0100."
  by: flai
  at: 2026-12-11T00:49:52Z
finalized:
  by: alex
  at: 2026-12-11T00:49:49Z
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
- T-0473 Scope an allow of clippy::result_large_err to each of the two WebSocket handshake callbacks
- T-0474 Say in portcullis's TESTING.md and the contributors guide that CI lints with the latest stable clippy

## Notes

Found on 2026-12-10 while troubleshooting main's failing build: CI run 48386303991 (job `rust`, step `cargo clippy`). The markdownlint failure of the `system-flow check` workflow is a separate story.

### Planning

Touches. The story declared none, so `flai touches suggest` had nothing to start from; each touch is a file:

| Touch | Source | Why |
|-------|--------|-----|
| `portcullis/crates/authstar-proxy/tests/websocket_tests.rs` | design (the goal) | The two callbacks, at lines 226 and 840 on main, take the scoped `allow`. |
| `portcullis/TESTING.md` | design (criterion 3) | Its "Run everything" block lists the clippy command; the note on the latest stable clippy goes beside it. |
| `docs/contributors/index.md` | layout | Its CI paragraph says the Rust jobs lint "on stable"; one sentence there tells contributors to run `rustup update stable`, for portcullis and `clients/rust` alike. |

No folder touch and no `after`: the story reads no other story's output.

Forecast. flai gave 10m (140 s per unit of size over 47 done remediation stories, size 4). It stands at 30m: the change is a few lines, but the portcullis tier builds and tests the workspace (246 tests), and the agent builds it again under 1.100.1 for clippy, in a worktree whose target folder starts empty. Delivery moves from flai's 2026-12-11T05:40Z by the same 20m.

Cost of delay. The story has no inputs and no epic, so `flai cod` cannot work out a value. The inputs are asked for on the plan's thread; the value is written once they are set.

Criterion 4 can be checked only after acceptance and publishing, when CI runs on main; the story's agent leaves it unticked and says so.
