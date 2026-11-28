---
id: S-0059
type: story
nature: feature
title: The application-developer guide says what an upstream receives on a WebSocket upgrade through portcullis and what it must do itself
status: backlog
parent: E-0006
owner: bytepunx
created: 2026-11-28T04:45:11Z
updated: 2026-11-28T04:49:21Z
transitions: []
tags: [portcullis, docs]
topics: [portcullis, websocket, documentation]
touches: [docs/developers/index.md, docs/README.md, clients/README.md, portcullis/TESTING.md, design/stories/proxy/011a-websocket-upgrade-and-passthrough.md]
after: [S-0056, S-0057]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
draft: true
forecast:
  duration: 26m
  delivery: 2026-12-21T19:03:00Z
  basis: "Its own forecast of 26m; 20th in the pull order with an in-progress limit of 4, behind S-0032, S-0046, S-0048, S-0029, S-0034, S-0035, S-0036, S-0040, S-0041, S-0042, S-0044, S-0045, S-0047, S-0049, S-0050, S-0051, S-0053, S-0054, S-0055, S-0056, S-0057 and S-0058."
  by: flai
  at: 2026-11-28T04:49:21Z
---
# S-0059 The application-developer guide says what an upstream receives on a WebSocket upgrade through portcullis and what it must do itself

## Goal

A developer putting an application behind portcullis learns, in one place, what their upstream receives when a client opens a WebSocket and what portcullis leaves to them. authstar has no guide for application developers today: `docs/` has users, operators, and contributors, and `clients/README.md` covers the JWT libraries only. Spotter, the first application to use WebSockets, reads this guide to build its renewal and origin checks.

## Acceptance criteria

- [ ] A guide for application developers, `docs/developers/index.md`, indexed in `docs/README.md`, says what the upstream receives on an upgrade: the forwarded headers, the one internal JWT as `Authorization: Bearer` with its 60-second life, the `X-Forwarded-*` headers, and raw bytes after its `101`
- [ ] It says what portcullis refuses before the upstream (no session, an origin outside `cors.origin`), what it closes (an idle connection after `websocket.idleTimeout`, default 300 seconds), and what it does not do, as decided on TH-0105, linking the ADR S-0057 writes
- [ ] It says what the upstream must do itself: verify the token at the handshake against the tenant's JWKS, check roles, keep the connection busy within the idle timeout, and renew over HTTP at an interval and close a connection whose renewal fails, if the TH-0105 answer leaves that to the upstream
- [ ] `clients/README.md` links the guide, and `portcullis/TESTING.md`'s 011a row and its deferred paragraph say what is implemented and where it is tested, with no part of 011a still listed as deferred
- [ ] Story 011a's design document is marked implemented

## Tasks
- T-0250 docs/developers/index.md says what an upstream receives on a WebSocket upgrade and what it must do, linked from docs/README.md and clients/README.md
- T-0251 portcullis/TESTING.md lists 011a as implemented with no part deferred, and Story 011a is marked implemented

## Notes

The guide is a new audience folder because none of the three fits: users sign in to applications, operators run authstar, and contributors change it. If the story's agent finds an existing home that fits better, it records why in the narrative.

S-0054, outside this epic, adds a Rust crate for verifying the internal JWT and also writes to the application-developer documentation. The two may touch the guide in either order.
