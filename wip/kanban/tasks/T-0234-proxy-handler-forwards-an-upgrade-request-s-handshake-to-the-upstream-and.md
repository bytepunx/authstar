---
id: T-0234
type: task
nature: feature
title: proxy_handler forwards an upgrade request's handshake to the upstream and relays a non-101 answer unchanged
status: done
parent: S-0055
owner: bytepunx
created: 2026-11-28T04:46:10Z
updated: 2026-11-28T05:03:43Z
transitions:
  - to: ready
    at: 2026-11-28T04:55:26Z
    by: agent-S-0055
  - to: in-progress
    at: 2026-11-28T04:55:26Z
    by: agent-S-0055
  - to: done
    at: 2026-11-28T05:03:43Z
    by: agent-S-0055
stream: S-0055
tags: [portcullis]
touches: [portcullis/crates/authstar-proxy/src/proxy/mod.rs, portcullis/crates/authstar-proxy/src/proxy/websocket.rs, portcullis/crates/authstar-proxy/Cargo.toml, portcullis/Cargo.lock, portcullis/crates/authstar-proxy/tests/websocket_tests.rs]
usage:
  source: log
  seconds: 497
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 36
      output: 15157
      cache_read: 2927832
      cache_write: 56807
      cost: 1.2789
---
# T-0234 proxy_handler forwards an upgrade request's handshake to the upstream and relays a non-101 answer unchanged

## Work

Detect an upgrade request (`Connection` containing `upgrade`, `Upgrade: websocket`) in `proxy_handler` and hand it to a new module, `proxy/websocket.rs`. There, build the forwarded handshake as a plain request does (`build_forwarded_headers`, prefix routing, the gate's internal JWT as `Authorization: Bearer`), but keep `Connection`, `Upgrade`, and `Sec-WebSocket-*`, which `HOP_BY_HOP` strips today. Send it with a client that can take an HTTP/1.1 upgrade (hyper's client, or `reqwest`'s `Response::upgrade`), bounded by the application's `upstream.timeout`. Relay any answer other than `101` with its status, headers, and body; map connection failure to `502` and the timeout to `504`, as the plain path does. On `101`, answer the client `101` with the upstream's handshake headers; the byte copy is the next task.

Add `tests/websocket_tests.rs`: an upstream on a loopback listener that records the handshake it gets, the app served on a loopback listener with `ConnectInfo`, and tests for the forwarded headers, a `400` and a `403` from the upstream relayed unchanged, `502`, and `504`. Add the WebSocket client and server crates the tests use as dev-dependencies.

This task waits for none: it is the first layer.

## Done when

- An upgrade request reaches a loopback upstream with `Connection`, `Upgrade`, `Sec-WebSocket-*`, `X-Forwarded-*`, and the internal JWT, and no client `Authorization`
- A non-101 upstream answer, an unreachable upstream, and a slow one are answered as the story's criterion 3 says, each by a test in `tests/websocket_tests.rs`
- `cargo test --workspace` and `cargo clippy --workspace --all-targets -- -D warnings` pass in `portcullis/`

## Notes
