---
id: T-0236
type: task
nature: feature
title: A session upgrade and an API-key upgrade pass the real gate and reach the upstream with a verifiable internal JWT
status: done
parent: S-0055
owner: bytepunx
created: 2026-11-28T04:46:29Z
updated: 2026-11-28T05:16:05Z
transitions:
  - to: ready
    at: 2026-11-28T05:10:20Z
    by: agent-S-0055
  - to: in-progress
    at: 2026-11-28T05:10:20Z
    by: agent-S-0055
  - to: done
    at: 2026-11-28T05:16:05Z
    by: agent-S-0055
stream: S-0055
tags: [portcullis]
touches: [portcullis/crates/authstar-proxy/tests/websocket_tests.rs, portcullis/crates/authstar-proxy/Cargo.toml, portcullis/Cargo.lock, portcullis/crates/authstar-proxy/src/lib.rs, portcullis/crates/authstar-proxy/src/main.rs]
after: [T-0235]
usage:
  source: log
  seconds: 345
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 53
      output: 20138
      cache_read: 4623949
      cache_write: 120280
      cost: 2.2102
---
# T-0236 A session upgrade and an API-key upgrade pass the real gate and reach the upstream with a verifiable internal JWT

## Work

Add tests to `tests/websocket_tests.rs` that serve the proxy handler behind the real auth gate (`apply_auth_gate`), not behind a hand-built `ForwardContext`, with `wiremock` standing in for tower's `/enrich` and the API-key verification. One opens a WebSocket with a valid session cookie; one with `Authorization: Bearer authstar_<id>_<secret>`. In each, the upstream verifies the `Authorization: Bearer` token it receives with the tenant's internal public key (ES256, `kid`, the `tenant` protected header of ADR-0089), the API-key one finds `apiKeyId`, and messages then cross both ways. Add one where the client sends its own `Authorization` with a session, and the upstream gets only the internal JWT.

If serving the gate and handler together needs `build_app` from `main.rs`, move what the tests need into the crate's `lib.rs` rather than copying it, and add those paths to this task's touches.

Waits for T-0235: the messages after the handshake need its byte copy.

## Done when

- Both upgrades reach the upstream through the real gate, with tokens the tests verify, and exchange messages
- The client's own `Authorization` never reaches the upstream
- `cargo test --workspace` and `cargo clippy --workspace --all-targets -- -D warnings` pass in `portcullis/`

## Notes
