---
id: S-0056
type: story
nature: feature
title: portcullis refuses a WebSocket handshake without a session or from an origin outside cors.origin, before the upstream
status: backlog
parent: E-0006
owner: bytepunx
created: 2026-11-28T04:44:26Z
updated: 2026-11-28T04:49:21Z
transitions: []
tags: [portcullis]
topics: [portcullis, rust, websocket, security]
touches: [portcullis/crates/authstar-middleware/src/cors.rs, portcullis/crates/authstar-middleware/tests/integration_tests.rs, design/stories/proxy/011a-websocket-upgrade-and-passthrough.md, design/stories/proxy/019-cors.md, portcullis/TESTING.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
draft: true
forecast:
  duration: 1h
  delivery: 2026-12-03T00:09:00Z
  basis: "Its own forecast of 1h; 17th in the pull order with an in-progress limit of 4, behind S-0032, S-0046, S-0048, S-0029, S-0034, S-0035, S-0036, S-0040, S-0041, S-0042, S-0044, S-0045, S-0047, S-0049, S-0050, S-0051, S-0053, S-0054 and S-0055."
  by: flai
  at: 2026-11-28T04:49:21Z
---
# S-0056 portcullis refuses a WebSocket handshake without a session or from an origin outside cors.origin, before the upstream

## Goal

A WebSocket handshake that portcullis would not let through as a plain request, or that comes from a page on an origin the application does not trust, never reaches the upstream. A browser sends its cookies on a cross-site WebSocket handshake and the WebSocket protocol has no preflight, so without an origin check any page could open a connection with the user's session (cross-site WebSocket hijacking). Today `cors.rs` only adds `Access-Control-*` headers to a matching origin and refuses nothing. This story adds the handshake's origin check from [Story 011a](../../../design/stories/proxy/011a-websocket-upgrade-and-passthrough.md) and proves that the gate's refusals hold for a handshake.

## Acceptance criteria

- [ ] An upgrade request (`Connection: Upgrade`, `Upgrade: websocket`) whose `Origin` header names an origin that is neither in the application's `cors.origin` nor the application's own origin (its `server.publicUrl`, or a host in `hosts` on the request's scheme) is answered `403` with the gate's generic body, and the upstream receives nothing
- [ ] An upgrade whose `Origin` matches, and an upgrade with no `Origin` header, such as a non-browser client's with an API key, go on through the gate as any request does
- [ ] An upgrade with no session and no API key, with an expired or invalid session, or with an enrichment `Deny`, is answered as the gate answers any request (`401` for a client that is not a browser by Story 014, or the `Deny` status), and the upstream receives nothing
- [ ] The origin check applies to upgrade requests only: a plain request's CORS handling is unchanged, and the existing CORS tests pass unchanged
- [ ] Tests in `authstar-middleware` drive each case through the real gate and CORS layer against a `wiremock` upstream that asserts it received no request for each refused case
- [ ] Story 011a's design document states the origin rule, and `portcullis/TESTING.md` lists the refusals with their tests

## Tasks
- T-0238 cors_layer answers 403 to an upgrade request whose Origin is neither in cors.origin nor the application's own
- T-0239 Integration tests show each refused handshake never reaching the upstream
- T-0240 Story 011a and portcullis/TESTING.md state the handshake's origin rule and its refusals

## Notes

Story 019 (CORS) already parses `cors.origin`; this story reuses its matcher. Spotter, the first application to use WebSockets, keeps its own origin check as well (`../spotter/design/system/identity.md`), so this check is defence at the edge, not the only one.

The handshake and passthrough are S-0055; this story does not need them, because each case it tests is refused before the proxy handler runs.
