---
id: T-0255
type: task
nature: feature
title: The Rust crate's axum feature verifies the Bearer token in a tower layer and hands the claims to the handler, 401 otherwise
status: done
parent: S-0054
owner: bytepunx
created: 2026-11-28T04:55:56Z
updated: 2026-11-29T13:58:14Z
transitions:
  - to: ready
    at: 2026-11-29T13:53:46Z
    by: agent-S-0054
  - to: in-progress
    at: 2026-11-29T13:53:46Z
    by: agent-S-0054
  - to: done
    at: 2026-11-29T13:58:14Z
    by: agent-S-0054
stream: S-0054
tags: [clients, rust]
touches: [clients/rust/Cargo.toml, clients/rust/Cargo.lock, clients/rust/src/lib.rs, clients/rust/src/axum.rs, clients/rust/tests/axum_layer.rs]
after: [T-0254]
usage:
  source: log
  seconds: 268
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 41
      output: 16159
      cache_read: 3740819
      cache_write: 57853
      cost: 1.4588
---
# T-0255 The Rust crate's axum feature verifies the Bearer token in a tower layer and hands the claims to the handler, 401 otherwise

## Work

Add a cargo feature for the framework TH-0108 settles. The recommendation is `axum`, on axum 0.8, which spotter uses, and `tower` 0.5. It is off by default, so a caller without it builds neither.

`axum.rs`, compiled only with the feature:

- A `tower::Layer` built from a key source and the expected tenant. It reads `Authorization: Bearer <token>` and verifies it with `verify_internal_jwt`. It puts the claims in the request's extensions and calls the inner service.
- It answers 401 with an empty body when the header is missing, is not `Bearer`, or the token does not verify. It answers 503 when the key source cannot be reached, as the TypeScript core maps key resolution failed.
- An axum extractor that takes the claims from the extensions, and answers 401 when the layer did not run.
- A degraded token passes, and the handler sees `Degraded`. Refusing it is the handler's choice.

`tests/axum_layer.rs` drives a router with `tower::ServiceExt::oneshot`:

- a valid token reaches the handler with its claims
- a missing header, a non-Bearer header, and an expired token each get 401
- a key source that fails gets 503
- a WebSocket upgrade request, `GET` with `Connection: Upgrade`, `Upgrade: websocket`, and the `Sec-WebSocket-*` headers, is verified and reaches the handler as any other request.

This task waits for T-0254 because both change `Cargo.toml` and `Cargo.lock`, and for T-0253, whose failing key source gives the 503.

## Done when

- `cargo test --all-features` and `cargo clippy --all-targets --all-features -- -D warnings` pass in `clients/rust`
- `cargo build --no-default-features` passes, with no axum in its dependency tree
- `flai check --strict` and the markdown lint pass

## Notes
