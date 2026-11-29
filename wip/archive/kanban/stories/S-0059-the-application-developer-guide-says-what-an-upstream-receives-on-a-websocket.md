---
id: S-0059
type: story
nature: feature
title: The application-developer guide says what an upstream receives on a WebSocket upgrade through portcullis and what it must do itself
status: done
parent: E-0006
owner: bytepunx
created: 2026-11-28T04:45:11Z
updated: 2026-11-28T23:47:44Z
transitions:
  - to: ready
    at: 2026-11-28T04:54:12Z
    by: alex
  - to: in-progress
    at: 2026-11-28T22:56:38Z
    by: agent-S-0059
  - to: review
    at: 2026-11-28T23:31:57Z
    by: agent-S-0059
  - to: in-progress
    at: 2026-11-28T23:33:16Z
    by: agent
  - to: review
    at: 2026-11-28T23:39:23Z
    by: agent-S-0059
  - to: done
    at: 2026-11-28T23:47:44Z
    by: alex
tags: [portcullis, docs]
topics: [portcullis, websocket, documentation]
touches: [docs/developers/index.md, docs/README.md, clients/README.md, design/stories/proxy/011a-websocket-upgrade-and-passthrough.md, portcullis/TESTING.md, portcullis/crates/authstar-proxy/tests/websocket_tests.rs, design/issues/I-0060-portcullis-s-answers-502-when-the-upstream-is-unreachable-reuses-a-freed-port.md, design/issues/summary.md]
after: [S-0056, S-0057]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 2425
  priced_by: harness
  turns:
    - day: 2026-11-28
      ceremony: 7
      hand_edits: 2
      work: 71
  models:
    - model: claude-opus-5-5
      input: 258
      output: 43257
      cache_read: 14707397
      cache_write: 346593
      cost: 6.2865
  strategic:
    - kind: orchestrator
      seconds: 142
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 95
          output: 758
          cache_read: 3060424
          cache_write: 310440
          cost: 3.6119
cost_of_delay:
  value: 109.24
  by: planner-E-0006
  at: 2026-11-28T04:55:10Z
forecast:
  duration: 26m
  delivery: 2026-11-29T14:46:00Z
  basis: "Its own forecast of 26m; 1st in the pull order with an in-progress limit of 4, behind S-0058, S-0060, S-0061 and S-0063."
  by: flai
  at: 2026-11-28T22:51:46Z
finalized:
  by: alex
  at: 2026-11-28T04:54:12Z
---
# S-0059 The application-developer guide says what an upstream receives on a WebSocket upgrade through portcullis and what it must do itself

## Goal

A developer putting an application behind portcullis learns, in one place, what their upstream receives when a client opens a WebSocket and what portcullis leaves to them. authstar has no guide for application developers today: `docs/` has users, operators, and contributors, and `clients/README.md` covers the JWT libraries only. Spotter, the first application to use WebSockets, reads this guide to build its renewal and origin checks.

## Acceptance criteria

- [x] A guide for application developers, `docs/developers/index.md`, indexed in `docs/README.md`, says what the upstream receives on an upgrade: the forwarded headers, the one internal JWT as `Authorization: Bearer` with its 60-second life, the `X-Forwarded-*` headers, and raw bytes after its `101`
- [x] It says what portcullis refuses before the upstream (no session, an origin outside `cors.origin`), what it closes (an idle connection after `websocket.idleTimeout`, default 300 seconds), and what it does not do, as decided on TH-0105, linking the ADR S-0057 writes
- [x] It says what the upstream must do itself: verify the token at the handshake against the tenant's JWKS, check roles, keep the connection busy within the idle timeout, and renew over HTTP at an interval and close a connection whose renewal fails, if the TH-0105 answer leaves that to the upstream
- [x] `clients/README.md` links the guide, and `portcullis/TESTING.md`'s 011a row and its deferred paragraph say what is implemented and where it is tested, with no part of 011a still listed as deferred
- [x] Story 011a's design document is marked implemented

## Tasks
- T-0250 docs/developers/index.md says what an upstream receives on a WebSocket upgrade and what it must do, linked from docs/README.md and clients/README.md
- T-0251 portcullis/TESTING.md lists 011a as implemented with no part deferred, and Story 011a is marked implemented
- T-0276 A WebSocket handshake test routes by prefix, so Story 011a's prefix-routing criterion is tested and ticked
- T-0278 The guide says an idle or forced close drops the connection with no WebSocket close frame, so a client sees 1006

## Notes

The guide is a new audience folder because none of the three fits: users sign in to applications, operators run authstar, and contributors change it. If the story's agent finds an existing home that fits better, it records why in the narrative.

S-0054, outside this epic, adds a Rust crate for verifying the internal JWT and also writes to the application-developer documentation. The two may touch the guide in either order.

### Planning

`after`: S-0056, whose origin rule (in `cors.rs` and Story 011a) the guide states; and S-0057, whose `websocket.idleTimeout` key and default and whose ADR on the TH-0105 decision the guide names and links. S-0057 waits for S-0055 in turn, so the handshake headers the guide lists are on main by then too.

Tasks and layers: one layer, T-0250 (the guide and its two indexes) beside T-0251 (TESTING.md and 011a marked implemented). They share no path.

Touches, and where each came from:

| Touch | Source |
|-------|--------|
| `portcullis/TESTING.md` | declared; criterion 4 |
| `docs/developers/index.md`, `docs/README.md` | layout: `docs/<audience>/index.md`, indexed in `docs/README.md`; criterion 1 |
| `clients/README.md` | design: the JWT verification the guide links; criterion 4 |
| `design/stories/proxy/011a-websocket-upgrade-and-passthrough.md` | criterion 5 |

`flai touches suggest` listed portcullis source files and tests that changed with `TESTING.md` (50% to 75%): this story changes no code, so they are left out. No folder touch is kept: the new folder holds the one file the task names.

Figures:

- Forecast: `flai forecast` gave 26m, 154 s per unit of size over 8 done feature stories, times size 10. It stands: the story is documentation of behaviour the stories before it built and tested.
- Cost of delay: 109.24 USD a week, as the operator set it on TH-0105: `flai cod`'s share of E-0006's 2000 USD-a-week penalty by forecast (26m of 7h56m). It stands.
- 2026-11-28T23:33:16Z: moved to in-progress: Review finding on TH-0121: the guide's "What portcullis closes" section should say an idle or forced close drops the connection with no WebSocket close frame, so a client sees code 1006. One wording addition, then back to review.
