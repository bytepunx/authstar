---
id: S-0057
type: story
nature: feature
title: An idle WebSocket through portcullis closes at its application's websocket.idleTimeout, and an active one outlives its session
status: backlog
parent: E-0006
owner: bytepunx
created: 2026-11-28T04:44:53Z
updated: 2026-11-28T04:48:50Z
transitions: []
tags: [portcullis]
topics: [portcullis, rust, websocket, configuration]
touches: [portcullis/crates/authstar-config/src/bundle.rs, portcullis/crates/authstar-config/src/validate.rs, portcullis/crates/authstar-middleware/src/state.rs, portcullis/crates/authstar-proxy/tests/integration_tests.rs, portcullis/crates/authstar-proxy/tests/me_tests.rs, portcullis/crates/authstar-proxy/tests/webhook_tests.rs, portcullis/crates/authstar-proxy/tests/websocket_tests.rs, portcullis/crates/authstar-proxy/src/proxy/websocket.rs, design/adrs/0115-an-open-websocket-outlives-its-session-and-its-upstream-renews-over-http.md, design/adrs/README.md, docs/operators/portcullis-configuration.md, docs/operators/index.md, design/stories/proxy/011a-websocket-upgrade-and-passthrough.md, portcullis/TESTING.md]
after: [S-0055]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
draft: true
forecast:
  duration: 1h30m
  delivery: 2026-12-15T22:25:00Z
  basis: flai forecast's 52m (154 s per unit over 7 done large feature stories, size 20) raised to 1h30m for timing tests on real sockets and an ADR
  by: planner-E-0006
  at: 2026-11-28T04:48:50Z
---
# S-0057 An idle WebSocket through portcullis closes at its application's websocket.idleTimeout, and an active one outlives its session

## Goal

An abandoned WebSocket does not hold a portcullis connection and an upstream connection open for ever, and an application owner knows how long a silent connection lives. [Story 011a](../../../design/stories/proxy/011a-websocket-upgrade-and-passthrough.md) asks for a configurable idle timeout and leaves its key and default open; this story sets them, as a per-application `websocket.idleTimeout`, and applies it to the passthrough S-0055 builds. It also settles what happens to an open connection when its session ends, as decided on TH-0105, records the decision in an ADR, and proves it with a test.

## Acceptance criteria

- [ ] An application's config accepts an optional `websocket` object with `idleTimeout`, in whole seconds, defaulting to 300 when the object or the key is absent; the startup validation refuses `0`, naming the tenant and application
- [ ] A passthrough that forwards no byte in either direction for the application's `idleTimeout` is closed on both sides; traffic in either direction, ping and pong frames included, restarts the count
- [ ] A connection that carries traffic stays open past the expiry of the internal JWT of its handshake and of the session JWT that authenticated it: portcullis checks auth once, at the handshake, as decided on TH-0105
- [ ] An ADR under `design/adrs/` records the TH-0105 decision: what portcullis does to an open connection when its session expires or the user logs out, and what an upstream must do instead
- [ ] Tests cover the default, the validation, the close after a short `idleTimeout`, a connection kept open by traffic, and a connection that outlives its tokens, over a real loopback listener, with tokio's paused clock where it fits
- [ ] `docs/operators/portcullis-configuration.md` documents `websocket.idleTimeout`, its default, and its validation, `docs/operators/index.md` lists the key, and Story 011a's design document names the key and default and points its session-expiry section at the ADR

## Tasks
- T-0241 An application's config takes websocket.idleTimeout, default 300 seconds, and validation refuses 0
- T-0242 An ADR records what portcullis does to an open WebSocket when its session ends, as TH-0105 decided
- T-0243 The passthrough closes both sides after idleTimeout with no byte either way, and outlives its tokens while busy
- T-0244 Operator docs, Story 011a, and TESTING.md name websocket.idleTimeout, its default, and the session-end decision

## Notes

300 seconds is longer than the 60 to 100 seconds common load balancers allow a silent connection, so a client that pings within any of those also stays inside portcullis's default. An application whose clients are silent longer raises it.

If the operator answers TH-0105 with the alternative, closing a connection when its session JWT expires, criterion 3 is rewritten to that and the close is a story of its own; this one keeps the idle timeout.
