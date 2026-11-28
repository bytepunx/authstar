---
id: S-0057
type: story
nature: feature
title: An idle WebSocket through portcullis closes at its application's websocket.idleTimeout, and an active one outlives its session
status: done
parent: E-0006
owner: bytepunx
created: 2026-11-28T04:44:53Z
updated: 2026-11-28T22:51:45Z
transitions:
  - to: ready
    at: 2026-11-28T04:54:12Z
    by: alex
  - to: in-progress
    at: 2026-11-28T22:07:47Z
    by: agent-S-0057
  - to: review
    at: 2026-11-28T22:50:54Z
    by: agent-S-0057
  - to: done
    at: 2026-11-28T22:51:45Z
    by: alex
tags: [portcullis]
topics: [portcullis, rust, websocket, configuration]
touches: [portcullis/crates/authstar-config/src/bundle.rs, portcullis/crates/authstar-config/src/validate.rs, portcullis/crates/authstar-middleware/src/state.rs, portcullis/crates/authstar-proxy/tests/integration_tests.rs, portcullis/crates/authstar-proxy/tests/me_tests.rs, portcullis/crates/authstar-proxy/tests/webhook_tests.rs, portcullis/crates/authstar-proxy/tests/websocket_tests.rs, portcullis/crates/authstar-proxy/src/proxy/websocket.rs, design/adrs/README.md, docs/operators/portcullis-configuration.md, docs/operators/index.md, design/stories/proxy/011a-websocket-upgrade-and-passthrough.md, portcullis/TESTING.md, design/adrs/0115-an-open-websocket-through-portcullis-outlives-its-session-and-its-upstream.md, portcullis/crates/authstar-middleware/src/cors.rs, design/tech/tech-stack.md, portcullis/crates/authstar-proxy/Cargo.toml, portcullis/crates/authstar-proxy/src/proxy/mod.rs]
after: [S-0055]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 2600
  priced_by: harness
  turns:
    - day: 2026-11-28
      ceremony: 4
      work: 86
  models:
    - model: claude-opus-5-5
      input: 276
      output: 68738
      cache_read: 22237808
      cache_write: 307042
      cost: 7.9521
  strategic:
    - kind: orchestrator
      seconds: 64
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 40
          output: 236
          cache_read: 1251202
          cache_write: 140531
          cost: 1.5005
cost_of_delay:
  value: 378.15
  by: planner-E-0006
  at: 2026-11-28T04:55:09Z
forecast:
  duration: 1h30m
  delivery: 2026-12-05T20:45:00Z
  basis: "Its own forecast of 1h30m; 1st in the pull order with an in-progress limit of 4, with nothing ahead of it."
  by: flai
  at: 2026-11-28T22:07:40Z
finalized:
  by: alex
  at: 2026-11-28T04:54:12Z
---
# S-0057 An idle WebSocket through portcullis closes at its application's websocket.idleTimeout, and an active one outlives its session

## Goal

An abandoned WebSocket does not hold a portcullis connection and an upstream connection open for ever, and an application owner knows how long a silent connection lives. [Story 011a](../../../design/stories/proxy/011a-websocket-upgrade-and-passthrough.md) asks for a configurable idle timeout and leaves its key and default open; this story sets them, as a per-application `websocket.idleTimeout`, and applies it to the passthrough S-0055 builds. It also settles what happens to an open connection when its session ends, as decided on TH-0105, records the decision in an ADR, and proves it with a test.

## Acceptance criteria

- [x] An application's config accepts an optional `websocket` object with `idleTimeout`, in whole seconds, defaulting to 300 when the object or the key is absent; the startup validation refuses `0`, naming the tenant and application
- [x] A passthrough that forwards no byte in either direction for the application's `idleTimeout` is closed on both sides; traffic in either direction, ping and pong frames included, restarts the count
- [x] A connection that carries traffic stays open past the expiry of the internal JWT of its handshake and of the session JWT that authenticated it: portcullis checks auth once, at the handshake, as decided on TH-0105
- [x] An ADR under `design/adrs/` records the TH-0105 decision: what portcullis does to an open connection when its session expires or the user logs out, and what an upstream must do instead
- [x] Tests cover the default, the validation, the close after a short `idleTimeout`, a connection kept open by traffic, and a connection that outlives its tokens, over a real loopback listener, with tokio's paused clock where it fits
- [x] `docs/operators/portcullis-configuration.md` documents `websocket.idleTimeout`, its default, and its validation, `docs/operators/index.md` lists the key, and Story 011a's design document names the key and default and points its session-expiry section at the ADR

## Tasks
- T-0241 An application's config takes websocket.idleTimeout, default 300 seconds, and validation refuses 0
- T-0242 An ADR records what portcullis does to an open WebSocket when its session ends, as TH-0105 decided
- T-0243 The passthrough closes both sides after idleTimeout with no byte either way, and outlives its tokens while busy
- T-0244 Operator docs, Story 011a, and TESTING.md name websocket.idleTimeout, its default, and the session-end decision

## Notes

300 seconds is longer than the 60 to 100 seconds common load balancers allow a silent connection, so a client that pings within any of those also stays inside portcullis's default. An application whose clients are silent longer raises it.

If the operator answers TH-0105 with the alternative, closing a connection when its session JWT expires, criterion 3 is rewritten to that and the close is a story of its own; this one keeps the idle timeout.

### Planning

`after`: S-0055, whose copy loop in `portcullis/crates/authstar-proxy/src/proxy/websocket.rs` this story wraps with the timeout, and whose `tests/websocket_tests.rs` harness its tests extend. Neither file is on main until S-0055 is accepted.

Assumptions: the key is per application, not per tenant as 011a's note suggests, because applications behind one tenant differ in how long their clients stay silent; it lives in a `websocket` object so later WebSocket settings have a home; the default is 300 seconds. All three are stated on the plan thread.

Tasks and layers: layer 1 holds T-0241 (the config key) and T-0242 (the ADR), which share no path; layer 2 is T-0243 (the timeout and the session test), which reads T-0241's runtime field; layer 3 is T-0244 (docs), which links T-0242's ADR and lists T-0243's tests.

Touches, and where each came from:

| Touch | Source |
|-------|--------|
| `portcullis/crates/authstar-config/src/bundle.rs` | declared; design: `ApplicationConfig` |
| `portcullis/crates/authstar-config/src/validate.rs` | co-change 75%; criterion 1's refusal |
| `portcullis/crates/authstar-middleware/src/state.rs` | co-change 100%: `ApplicationRuntime` carries the value |
| `portcullis/crates/authstar-proxy/tests/integration_tests.rs`, `me_tests.rs`, `webhook_tests.rs` | co-change 100% and 50%: each builds an `ApplicationRuntime` literally |
| `portcullis/crates/authstar-proxy/src/proxy/websocket.rs`, `tests/websocket_tests.rs` | layout: S-0055's module and tests; criteria 2, 3, 5 |
| `design/adrs/0115-an-open-websocket-outlives-its-session-and-its-upstream-renews-over-http.md`, `design/adrs/README.md` | criterion 4; the number and slug are predicted, and T-0242 corrects them to what `flai adr new` writes |
| `docs/operators/portcullis-configuration.md`, `docs/operators/index.md`, `design/stories/proxy/011a-websocket-upgrade-and-passthrough.md`, `portcullis/TESTING.md` | criterion 6 |

`flai touches suggest` also listed `secrets.rs`, `gate.rs`, `session.rs`, `keys.rs`, `callback.rs`, `router.rs`, `lib.rs`, and `main.rs` at 50% to 75%: they changed with `bundle.rs` for key and route work, which this story does not do, so they are left out. No folder touch is kept.

Figures:

- Forecast: `flai forecast` gave 52m, 154 s per unit of size over 7 done large feature stories, times size 20. It is raised to 1h30m: half of the size is mechanical (the literal `ApplicationRuntime` builders and the docs), but the timing tests on real sockets and the ADR take longer than the median. flai plays the delivery out from the pull order.
- Cost of delay: 378.15 USD a week, as the operator set it on TH-0105: `flai cod`'s share of E-0006's 2000 USD-a-week penalty by forecast (1h30m of 7h56m). It stands.
