---
id: S-0055
type: story
nature: feature
title: portcullis forwards a WebSocket handshake to the upstream and passes bytes both ways after its 101
status: done
parent: E-0006
owner: bytepunx
created: 2026-11-28T04:44:15Z
updated: 2026-11-28T22:07:39Z
transitions:
  - to: ready
    at: 2026-11-28T04:54:11Z
    by: alex
  - to: in-progress
    at: 2026-11-28T04:54:19Z
    by: agent-S-0055
  - to: review
    at: 2026-11-28T05:19:50Z
    by: agent-S-0055
  - to: in-progress
    at: 2026-11-28T21:45:25Z
    by: flai
  - to: review
    at: 2026-11-28T21:47:52Z
    by: agent-S-0055
  - to: done
    at: 2026-11-28T22:07:39Z
    by: alex
tags: [portcullis]
topics: [portcullis, rust, websocket]
touches: [portcullis/crates/authstar-proxy/src/proxy/mod.rs, portcullis/crates/authstar-proxy/src/proxy/websocket.rs, portcullis/crates/authstar-proxy/Cargo.toml, portcullis/Cargo.lock, portcullis/crates/authstar-proxy/tests/websocket_tests.rs, portcullis/TESTING.md, design/tech/tech-stack.md, portcullis/crates/authstar-proxy/src/lib.rs, portcullis/crates/authstar-proxy/src/main.rs]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1691
  priced_by: harness
  turns:
    - day: 2026-11-28
      ceremony: 3
      hand_edits: 1
      work: 65
  models:
    - model: claude-opus-5-5
      input: 262
      output: 98709
      cache_read: 22665365
      cache_write: 589581
      cost: 10.8339
  strategic:
    - kind: orchestrator
      seconds: 59
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 36
          output: 234
          cache_read: 1115530
          cache_write: 154960
          cost: 1.3759
cost_of_delay:
  value: 504.2
  by: planner-E-0006
  at: 2026-11-28T04:55:09Z
forecast:
  duration: 2h
  delivery: 2026-12-10T11:12:00Z
  basis: "Its own forecast of 2h; 1st in the pull order with an in-progress limit of 4, behind S-0032, S-0046 and S-0048."
  by: flai
  at: 2026-11-28T04:54:16Z
finalized:
  by: alex
  at: 2026-11-28T04:54:11Z
---
# S-0055 portcullis forwards a WebSocket handshake to the upstream and passes bytes both ways after its 101

## Goal

A browser or an API client opens a WebSocket to an application through portcullis and exchanges messages with the upstream in both directions. Today `proxy_handler` in `portcullis/crates/authstar-proxy/src/proxy/mod.rs` strips `Connection` and `Upgrade` as hop-by-hop headers and sends the handshake as a buffered request, so the upstream never sees an upgrade. This story builds the handshake and passthrough half of [Story 011a](../../../design/stories/proxy/011a-websocket-upgrade-and-passthrough.md): the gate authenticates the handshake as any request, the handshake is forwarded with the gate's internal JWT, and after the upstream's `101 Switching Protocols` portcullis copies raw bytes between the two connections until either closes.

## Acceptance criteria

- [x] A request with `Connection: Upgrade` and `Upgrade: websocket` that the auth gate lets through is forwarded to the upstream that prefix routing (Story 012) picks for its path, keeping `Connection`, `Upgrade`, and the `Sec-WebSocket-*` headers, setting `X-Forwarded-For`, `X-Forwarded-Proto`, and `X-Forwarded-Host` as for a plain request, and carrying the gate's internal JWT as `Authorization: Bearer` in place of any `Authorization` the client sent
- [x] When the upstream answers `101 Switching Protocols`, portcullis answers the client `101` with the upstream's handshake headers, then copies bytes both ways without buffering a message until either side closes; a close or error on one side closes the other, leaving no half-open pair
- [x] An upstream answer other than `101` reaches the client with its status, headers, and body unchanged; an unreachable upstream answers `502` and a handshake that outlasts the application's `upstream.timeout` answers `504`, as a plain request does
- [x] A session-authenticated upgrade and an API-key-authenticated upgrade (`Authorization: Bearer authstar_<id>_<secret>`) each reach the upstream with an internal JWT that the test verifies against the tenant's internal public key, the API-key one carrying `apiKeyId`
- [x] Tests in `authstar-proxy` run the real app on a loopback listener against a real WebSocket upstream and exchange messages in both directions, text and binary; the existing plain-request tests still pass unchanged
- [x] `portcullis/TESTING.md` lists 011a's handshake and passthrough as implemented, with the tests that cover them, and `design/tech/tech-stack.md` records each dependency the story adds

## Tasks
- T-0234 proxy_handler forwards an upgrade request's handshake to the upstream and relays a non-101 answer unchanged
- T-0235 After the upstream's 101, portcullis copies bytes both ways and closes each side when the other closes
- T-0236 A session upgrade and an API-key upgrade pass the real gate and reach the upstream with a verifiable internal JWT
- T-0237 portcullis/TESTING.md and tech-stack.md record 011a's handshake and passthrough and the crates they add

## Notes

The gate (`gate.rs`) already authenticates any request, session or API key, and mints the internal JWT into the `ForwardContext`; this story adds no auth logic. The refusal of a handshake from an origin outside `cors.origin` is S-0056, planned beside this one, and the idle timeout is S-0057, which wraps the copy loop this story writes.

`axum` already carries its `ws` feature in `authstar-proxy/Cargo.toml`, but `axum::extract::ws` terminates the protocol, and portcullis must not: it relays bytes. Hyper's upgrade (`hyper::upgrade::on` on both the inbound request and the upstream response) with `tokio::io::copy_bidirectional` is the likely shape; the story's agent chooses and records it in the narrative.

### Planning

`after`: none. The story builds on the gate and proxy already on main.

Tasks and layers: T-0234 (handshake forward, non-101 relay), then T-0235 (byte copy and close), then T-0236 (session and API-key upgrades through the real gate), then T-0237 (TESTING.md, tech-stack.md, and the handler's doc comment). One task per layer: each extends `tests/websocket_tests.rs`, which the one before writes.

Touches, and where each came from:

| Touch | Source |
|-------|--------|
| `portcullis/crates/authstar-proxy/src/proxy/mod.rs` | declared; design: `proxy_handler` and `HOP_BY_HOP` |
| `portcullis/crates/authstar-proxy/src/proxy/websocket.rs` | layout: new module beside `routing.rs` for the upgrade path |
| `portcullis/crates/authstar-proxy/Cargo.toml`, `portcullis/Cargo.lock` | layout: hyper client and WebSocket test crates |
| `portcullis/crates/authstar-proxy/tests/websocket_tests.rs` | layout: new test file beside `me_tests.rs` and `webhook_tests.rs`; criterion 5 |
| `portcullis/TESTING.md`, `design/tech/tech-stack.md` | criterion 6 |

`flai touches suggest` also listed `tests/integration_tests.rs` (100%), `state.rs`, `main.rs`, and the middleware's tests (50%). The new tests go in their own file, and the upgrade needs no new state, so they are left out; T-0236 adds `main.rs` and `lib.rs` if serving the gate with the handler needs `build_app` moved. No folder touch is kept.

Figures:

- Forecast: `flai forecast` gave 34m, 154 s per unit of size over 7 done large feature stories, times size 13. It is raised to 2h: the upgrade path is new code beside the buffered proxy, on hyper's upgrade API, and each of four tasks runs real-socket tests. flai plays the delivery out from the pull order.
- Cost of delay: 504.20 USD a week, as the operator set it on TH-0105: `flai cod`'s share of E-0006's 2000 USD-a-week penalty by forecast (2h of 7h56m). It stands.

### Verification

Every criterion was verified by the `authstar-proxy` tests, which serve the real app on a loopback listener against a real WebSocket upstream. The close-out passed at `4a0b4d42`. The kluster namespace `s-0055` was not deployed before review. Both agent namespaces (`kluster.agent_namespaces`, 2) are held by S-0043 and S-0048. No criterion needs the cluster, and S-0058 adds the harness's WebSocket check. Until then, the deploy at review shows only that the golden path does not regress.
- 2026-11-28T21:45:25Z: moved to in-progress: rebase and resolve job S-0055-20261128T214525Z: the rebase of story/S-0055 onto main stopped on conflicts in portcullis/TESTING.md, which flai aborted, so the branch is as it was; its agent settles it in the worktree and syncs it with flai stream sync S-0055

### Removals kept

- `portcullis/TESTING.md`, kept by alex at 2026-11-28T22:07:39Z: the test-count paragraph, the 011a table row, and the deferred-work paragraph are rewritten to cover S-0055 and S-0056 together; S-0056's refusals stay credited
