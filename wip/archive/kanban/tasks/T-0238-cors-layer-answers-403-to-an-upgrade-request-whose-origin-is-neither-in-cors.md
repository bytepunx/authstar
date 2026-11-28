---
id: T-0238
type: task
nature: feature
title: cors_layer answers 403 to an upgrade request whose Origin is neither in cors.origin nor the application's own
status: done
parent: S-0056
owner: bytepunx
created: 2026-11-28T04:46:42Z
updated: 2026-11-28T05:06:18Z
transitions:
  - to: ready
    at: 2026-11-28T05:03:38Z
    by: agent-S-0056
  - to: in-progress
    at: 2026-11-28T05:03:38Z
    by: agent-S-0056
  - to: done
    at: 2026-11-28T05:06:18Z
    by: agent-S-0056
stream: S-0056
tags: [portcullis, security]
touches: [portcullis/crates/authstar-middleware/src/cors.rs, portcullis/crates/authstar-middleware/src/gate.rs]
usage:
  source: log
  seconds: 160
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 7
      output: 2241
      cache_read: 514919
      cache_write: 11932
      cost: 0.2368
---
# T-0238 cors_layer answers 403 to an upgrade request whose Origin is neither in cors.origin nor the application's own

## Work

In `cors.rs`, which already resolves the request's application by `Host` and reads `Origin`, refuse an upgrade request (`Connection` containing `upgrade`, `Upgrade: websocket`) whose `Origin` is present and matches neither the application's `cors.origin` (Story 019's matcher) nor the application's own origin: its `server.publicUrl`, or `<scheme>://<host>` for a host in its `hosts`. Answer `403` with the gate's generic body (`generic_body_for_status`) and never call `next`. A request with no `Origin`, a matching one, or no upgrade goes on unchanged. Add unit tests inline for the matching rule: in `cors.origin`, the public URL, a host, a mismatch, a scheme mismatch, no `Origin`, and a plain request with a foreign `Origin` still passed on.

The CORS layer runs outside the gate (`router.rs`'s `apply_cors`), so the refusal happens before the gate and the upstream. If the generic body is private to `gate.rs`, make it reachable from `cors.rs` and add `gate.rs` to this task's touches.

This task waits for none: it is the first layer.

## Done when

- The unit tests for each matching case pass
- `cargo test --workspace` and `cargo clippy --workspace --all-targets -- -D warnings` pass in `portcullis/`, the existing CORS tests unchanged

## Notes
