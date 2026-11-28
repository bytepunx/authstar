---
id: T-0243
type: task
nature: feature
title: The passthrough closes both sides after idleTimeout with no byte either way, and outlives its tokens while busy
status: done
parent: S-0057
owner: bytepunx
created: 2026-11-28T04:47:23Z
updated: 2026-11-28T22:23:39Z
transitions:
  - to: ready
    at: 2026-11-28T22:08:23Z
    by: agent-S-0057
  - to: in-progress
    at: 2026-11-28T22:15:23Z
    by: agent-S-0057
  - to: done
    at: 2026-11-28T22:23:39Z
    by: agent-S-0057
stream: S-0057
tags: [portcullis]
touches: [portcullis/crates/authstar-proxy/src/proxy/websocket.rs, portcullis/crates/authstar-proxy/tests/websocket_tests.rs, design/tech/tech-stack.md, portcullis/crates/authstar-proxy/Cargo.toml, portcullis/crates/authstar-proxy/src/proxy/mod.rs]
after: [T-0241]
usage:
  source: log
  seconds: 496
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 53
      output: 13214
      cache_read: 4275024
      cache_write: 59026
      cost: 1.5287
---
# T-0243 The passthrough closes both sides after idleTimeout with no byte either way, and outlives its tokens while busy

## Work

Wrap the copy loop S-0055 wrote in `proxy/websocket.rs` with the application's `idleTimeout`: a deadline that any byte read from either side pushes back, and that, when it passes, shuts down both connections and logs the close at `debug` with the application and the idle time. Pings and pongs are bytes, so they keep a connection open.

In `tests/websocket_tests.rs`, with a short `idleTimeout` (and tokio's paused clock where the real sockets allow it): a silent connection closed on both sides at the timeout; one kept open past several timeouts by traffic in one direction, then the other; one kept open by pings alone; and one that carries traffic past its internal JWT's 60 seconds and past a short session JWT's expiry and stays open, which is the TH-0105 decision as recommended. If the operator chose otherwise on TH-0105, write that test to the decision instead and say so in this task's Notes.

Waits for T-0241, which gives `ApplicationRuntime` its `idleTimeout`.

## Done when

- Each case above is a passing test
- `cargo test --workspace` and `cargo clippy --workspace --all-targets -- -D warnings` pass in `portcullis/`

## Notes
