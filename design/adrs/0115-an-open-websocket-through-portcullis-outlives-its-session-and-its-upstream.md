---
id: ADR-0115
title: "An open WebSocket through portcullis outlives its session, and its upstream learns of lost access by making its client renew over HTTP"
status: accepted
date: 2026-11-28
supersedes: []
superseded_by: []
---

# ADR-0115 An open WebSocket through portcullis outlives its session, and its upstream learns of lost access by making its client renew over HTTP

## Context

Portcullis authenticates a WebSocket upgrade once, at the handshake ([Story 011a](../stories/proxy/011a-websocket-upgrade-and-passthrough.md)). After the `101` it relays bytes and reads no frame. The internal JWT it forwards on the handshake lives 60 seconds, and the session JWT that authenticated it lives as long as the tenant's session setting (168h in the integration harness). Either can expire while the connection is still open.

Logout does not invalidate a session JWT ([Story 016](../stories/proxy/016-logout-endpoint.md)): it clears the cookie in one browser. A portcullis replica therefore cannot learn that a user logged out elsewhere, or that their roles changed. Spotter, the first application to serve WebSockets behind portcullis, already plans for its client to renew over HTTP while a connection is open.

TH-0105 asked the operator what portcullis does to an open connection when its session ends. The operator answered on 2026-11-28 by taking the recommendation.

## Decision

Portcullis keeps an open WebSocket connection open after the internal JWT of its handshake expires, after the session JWT that authenticated it expires, and after the user logs out. It closes a connection only when one side closes it, or when no byte has moved in either direction for the application's `websocket.idleTimeout`. An upstream that must stop serving a user who lost access makes its client renew over HTTP through portcullis at an interval it chooses, and closes the connection when a renewal fails.

## Consequences

- Portcullis keeps no state per connection beyond the relay and its idle deadline, and needs no clock check per frame.
- An upstream that needs revocation, a role change, or session expiry to end a connection does it itself, through the HTTP renewal. The renewal goes through portcullis's gate like any request, so it sees logout, expiry, and the current roles.
- An upstream that does nothing serves a connection for as long as it carries traffic, whatever happens to the session. The application-developer guide (S-0059) says so.
- A test in `portcullis/crates/authstar-proxy/tests/websocket_tests.rs` proves that a busy connection outlives both tokens.

## Alternatives considered

- Close each connection when the session JWT of its handshake expires, with an optional `websocket.maxAge`. Rejected: it covers expiry only, not logout or role changes, so the upstream still needs the renewal, and it adds a timer per connection to portcullis for a partial guarantee.
- Re-check the session on every frame or at intervals. Rejected: portcullis would have to parse frames and track sessions, and still could not see a logout on another replica.
