---
id: S-0055
type: story
nature: feature
title: portcullis forwards a WebSocket handshake to the upstream and passes bytes both ways after its 101
status: backlog
parent: E-0006
owner: bytepunx
created: 2026-11-28T04:44:15Z
updated: 2026-11-28T04:49:21Z
transitions: []
tags: [portcullis]
topics: [portcullis, rust, websocket]
touches: [portcullis/crates/authstar-proxy/src/proxy/mod.rs, portcullis/crates/authstar-proxy/src/proxy/websocket.rs, portcullis/crates/authstar-proxy/Cargo.toml, portcullis/Cargo.lock, portcullis/crates/authstar-proxy/tests/websocket_tests.rs, portcullis/TESTING.md, design/tech/tech-stack.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
draft: true
forecast:
  duration: 2h
  delivery: 2026-12-10T14:12:00Z
  basis: "Its own forecast of 2h; 16th in the pull order with an in-progress limit of 4, behind S-0032, S-0046, S-0048, S-0029, S-0034, S-0035, S-0036, S-0040, S-0041, S-0042, S-0044, S-0045, S-0047, S-0049, S-0050, S-0051, S-0053 and S-0054."
  by: flai
  at: 2026-11-28T04:49:21Z
---
# S-0055 portcullis forwards a WebSocket handshake to the upstream and passes bytes both ways after its 101

## Goal

A browser or an API client opens a WebSocket to an application through portcullis and exchanges messages with the upstream in both directions. Today `proxy_handler` in `portcullis/crates/authstar-proxy/src/proxy/mod.rs` strips `Connection` and `Upgrade` as hop-by-hop headers and sends the handshake as a buffered request, so the upstream never sees an upgrade. This story builds the handshake and passthrough half of [Story 011a](../../../design/stories/proxy/011a-websocket-upgrade-and-passthrough.md): the gate authenticates the handshake as any request, the handshake is forwarded with the gate's internal JWT, and after the upstream's `101 Switching Protocols` portcullis copies raw bytes between the two connections until either closes.

## Acceptance criteria

- [ ] A request with `Connection: Upgrade` and `Upgrade: websocket` that the auth gate lets through is forwarded to the upstream that prefix routing (Story 012) picks for its path, keeping `Connection`, `Upgrade`, and the `Sec-WebSocket-*` headers, setting `X-Forwarded-For`, `X-Forwarded-Proto`, and `X-Forwarded-Host` as for a plain request, and carrying the gate's internal JWT as `Authorization: Bearer` in place of any `Authorization` the client sent
- [ ] When the upstream answers `101 Switching Protocols`, portcullis answers the client `101` with the upstream's handshake headers, then copies bytes both ways without buffering a message until either side closes; a close or error on one side closes the other, leaving no half-open pair
- [ ] An upstream answer other than `101` reaches the client with its status, headers, and body unchanged; an unreachable upstream answers `502` and a handshake that outlasts the application's `upstream.timeout` answers `504`, as a plain request does
- [ ] A session-authenticated upgrade and an API-key-authenticated upgrade (`Authorization: Bearer authstar_<id>_<secret>`) each reach the upstream with an internal JWT that the test verifies against the tenant's internal public key, the API-key one carrying `apiKeyId`
- [ ] Tests in `authstar-proxy` run the real app on a loopback listener against a real WebSocket upstream and exchange messages in both directions, text and binary; the existing plain-request tests still pass unchanged
- [ ] `portcullis/TESTING.md` lists 011a's handshake and passthrough as implemented, with the tests that cover them, and `design/tech/tech-stack.md` records each dependency the story adds

## Tasks
- T-0234 proxy_handler forwards an upgrade request's handshake to the upstream and relays a non-101 answer unchanged
- T-0235 After the upstream's 101, portcullis copies bytes both ways and closes each side when the other closes
- T-0236 A session upgrade and an API-key upgrade pass the real gate and reach the upstream with a verifiable internal JWT
- T-0237 portcullis/TESTING.md and tech-stack.md record 011a's handshake and passthrough and the crates they add

## Notes

The gate (`gate.rs`) already authenticates any request, session or API key, and mints the internal JWT into the `ForwardContext`; this story adds no auth logic. The refusal of a handshake from an origin outside `cors.origin` is S-story "portcullis refuses a WebSocket handshake…", planned beside this one, and the idle timeout is a later story that wraps the copy loop this one writes.

`axum` already carries its `ws` feature in `authstar-proxy/Cargo.toml`, but `axum::extract::ws` terminates the protocol, and portcullis must not: it relays bytes. Hyper's upgrade (`hyper::upgrade::on` on both the inbound request and the upstream response) with `tokio::io::copy_bidirectional` is the likely shape; the story's agent chooses and records it in the narrative.
