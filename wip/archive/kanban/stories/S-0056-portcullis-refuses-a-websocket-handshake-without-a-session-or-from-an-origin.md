---
id: S-0056
type: story
nature: feature
title: portcullis refuses a WebSocket handshake without a session or from an origin outside cors.origin, before the upstream
status: done
parent: E-0006
owner: bytepunx
created: 2026-11-28T04:44:26Z
updated: 2026-11-28T05:40:29Z
transitions:
  - to: ready
    at: 2026-11-28T04:54:12Z
    by: alex
  - to: in-progress
    at: 2026-11-28T05:02:40Z
    by: agent-S-0056
  - to: review
    at: 2026-11-28T05:15:44Z
    by: agent-S-0056
  - to: done
    at: 2026-11-28T05:40:29Z
    by: alex
tags: [portcullis]
topics: [portcullis, rust, websocket, security]
touches: [portcullis/crates/authstar-middleware/src/cors.rs, portcullis/crates/authstar-middleware/tests/integration_tests.rs, design/stories/proxy/011a-websocket-upgrade-and-passthrough.md, design/stories/proxy/019-cors.md, portcullis/TESTING.md, portcullis/crates/authstar-middleware/src/gate.rs]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 796
  priced_by: harness
  turns:
    - day: 2026-11-28
      ceremony: 3
      test_runs: 1
      hand_edits: 2
      work: 41
  models:
    - model: claude-opus-5-5
      input: 134
      output: 40735
      cache_read: 9358158
      cache_write: 216845
      cost: 4.3034
  strategic:
    - kind: orchestrator
      seconds: 56
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 36
          output: 240
          cache_read: 1198591
          cache_write: 145247
          cost: 1.4582
cost_of_delay:
  value: 252.1
  by: planner-E-0006
  at: 2026-11-28T04:55:09Z
forecast:
  duration: 1h
  delivery: 2026-12-02T20:08:00Z
  basis: "Its own forecast of 1h; 1st in the pull order with an in-progress limit of 4, behind S-0032, S-0048 and S-0055."
  by: flai
  at: 2026-11-28T05:02:34Z
finalized:
  by: alex
  at: 2026-11-28T04:54:11Z
---
# S-0056 portcullis refuses a WebSocket handshake without a session or from an origin outside cors.origin, before the upstream

## Goal

A WebSocket handshake that portcullis would not let through as a plain request, or that comes from a page on an origin the application does not trust, never reaches the upstream. A browser sends its cookies on a cross-site WebSocket handshake and the WebSocket protocol has no preflight, so without an origin check any page could open a connection with the user's session (cross-site WebSocket hijacking). Today `cors.rs` only adds `Access-Control-*` headers to a matching origin and refuses nothing. This story adds the handshake's origin check from [Story 011a](../../../design/stories/proxy/011a-websocket-upgrade-and-passthrough.md) and proves that the gate's refusals hold for a handshake.

## Acceptance criteria

- [x] An upgrade request (`Connection: Upgrade`, `Upgrade: websocket`) whose `Origin` header names an origin that is neither in the application's `cors.origin` nor the application's own origin (its `server.publicUrl`, or a host in `hosts` on the request's scheme) is answered `403` with the gate's generic body, and the upstream receives nothing
- [x] An upgrade whose `Origin` matches, and an upgrade with no `Origin` header, such as a non-browser client's with an API key, go on through the gate as any request does
- [x] An upgrade with no session and no API key, with an expired or invalid session, or with an enrichment `Deny`, is answered as the gate answers any request (`401` for a client that is not a browser by Story 014, or the `Deny` status), and the upstream receives nothing
- [x] The origin check applies to upgrade requests only: a plain request's CORS handling is unchanged, and the existing CORS tests pass unchanged
- [x] Tests in `authstar-middleware` drive each case through the real gate and CORS layer against a `wiremock` upstream that asserts it received no request for each refused case
- [x] Story 011a's design document states the origin rule, and `portcullis/TESTING.md` lists the refusals with their tests

## Tasks
- T-0238 cors_layer answers 403 to an upgrade request whose Origin is neither in cors.origin nor the application's own
- T-0239 Integration tests show each refused handshake never reaching the upstream
- T-0240 Story 011a and portcullis/TESTING.md state the handshake's origin rule and its refusals

## Notes

Story 019 (CORS) already parses `cors.origin`; this story reuses its matcher. Spotter, the first application to use WebSockets, keeps its own origin check as well (`../spotter/design/system/identity.md`), so this check is defence at the edge, not the only one.

The handshake and passthrough are S-0055; this story does not need them, because each case it tests is refused before the proxy handler runs.

### Planning

`after`: none. The check sits in the CORS layer, which runs before the gate and the proxy handler, so it reads nothing S-0055 writes; the two run together.

Assumptions: an upgrade with no `Origin` passes to the gate, since browsers always send one and API-key clients often do not; and the application's own origin always passes, so a same-origin page needs no `cors` entry. Both are stated on the plan thread.

Tasks and layers: T-0238 (the check and its unit tests), then T-0239 (integration tests through the gate), then T-0240 (011a, 019, and TESTING.md). T-0239 tests T-0238's `403`, and T-0240 names T-0239's tests.

Touches, and where each came from:

| Touch | Source |
|-------|--------|
| `portcullis/crates/authstar-middleware/src/cors.rs` | declared; design: Story 019's layer, which reads `Host` and `Origin` already |
| `portcullis/crates/authstar-middleware/tests/integration_tests.rs` | layout: the gate's behaviour tests; criterion 5 |
| `design/stories/proxy/011a-websocket-upgrade-and-passthrough.md`, `design/stories/proxy/019-cors.md` | design: the rule's two stories; criterion 6 |
| `portcullis/TESTING.md` | criterion 6 |

`flai touches suggest` found no file changed often with `cors.rs`. `gate.rs` is left out unless T-0238 must expose its generic body. No folder touch is kept.

Figures:

- Forecast: `flai forecast` gave 29m, 154 s per unit of size over 8 done feature stories, times size 11. It is raised to 1h: the code is small, but T-0239 drives eight cases through the gate with zero-request expectations. flai plays the delivery out from the pull order.
- Cost of delay: 252.10 USD a week, as the operator set it on TH-0105: `flai cod`'s share of E-0006's 2000 USD-a-week penalty by forecast (1h of 7h56m). It stands.

### Verification

Every criterion was checked by the in-process tests: the unit tests in `cors.rs`, and the `ws_handshake_*` integration tests through the real CORS layer and gate against a `wiremock` upstream. The close-out passed at 002b6f6. The kluster namespace was not deployed before review. `kluster_deploy` refused because S-0043 and S-0048 hold the two namespaces `kluster.agent_namespaces` allows, so the review's deploy is the first run on a cluster. No criterion needs a cluster to be verified. The golden path sends no WebSocket handshake (that is S-0058), so the cluster can only show that plain requests still pass.
