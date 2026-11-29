---
id: E-0006
type: epic
nature: feature
title: WebSocket upgrades pass through portcullis so applications can serve live connections
status: done
owner: alex
created: 2026-11-28T03:47:49Z
updated: 2026-11-28T23:47:44Z
transitions:
  - to: ready
    at: 2026-11-28T04:54:11Z
    by: alex
  - to: in-progress
    at: 2026-11-28T04:54:19Z
    by: agent-S-0055
  - to: review
    at: 2026-11-28T23:40:18Z
    by: agent-S-0058
  - to: done
    at: 2026-11-28T23:47:44Z
    by: alex
tags: []
touches: [portcullis]
usage:
  source: sum
  seconds: 11197
  estimated: true
  priced_by: estimate
  turns:
    - day: 2026-11-28
      ceremony: 17
      test_runs: 3
      hand_edits: 6
      work: 366
  models:
    - model: claude-opus-5-5
      input: 1228
      output: 253964
      cache_read: 96314372
      cache_write: 1983388
      cost: 40.1241
  strategic:
    - kind: planner
      seconds: 533
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 169
          output: 53389
          cache_read: 13531397
          cache_write: 301479
          cost: 5.737
    - kind: orchestrator
      seconds: 446
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 289
          output: 2069
          cache_read: 9253698
          cache_write: 1134519
          cost: 11.1991
cost_of_delay:
  inputs:
    revenue_per_week: 0
    penalty_per_week: 2000
    by: alex
    at: 2026-11-28T04:53:56Z
---
# E-0006 WebSocket upgrades pass through portcullis so applications can serve live connections

## Outcome

An application behind portcullis can serve WebSocket connections. Today portcullis forwards a `Connection: Upgrade` request as a plain buffered HTTP request, which fails. The passthrough is designed in `design/stories/proxy/011a-websocket-upgrade-and-passthrough.md` and is not implemented; `portcullis/TESTING.md` lists 011a as deferred.

Done means:

- [ ] A browser with a session opens a WebSocket to an application through portcullis and exchanges messages in both directions.
- [ ] An upgrade without a session, or from an origin not in `cors.origin`, is refused before it reaches the upstream.
- [ ] The upstream receives the internal JWT on the upgrade request and can verify it against the tenant's JWKS.
- [ ] An API key authenticates an upgrade as it does any request.
- [ ] An idle connection is closed at a configured timeout. Story 011a leaves the config key and its default open; this epic sets them.
- [ ] What happens to an open connection when its session ends is decided, implemented or documented, and tested.
- [ ] The harness in `integration/` proves an upgrade end to end against an upstream.
- [ ] The application-developer documentation and `portcullis/TESTING.md` say what an upstream receives on an upgrade and what it must do itself.

## Stories

None written yet. The planner or the agent that takes this epic writes them.
- S-0055 portcullis forwards a WebSocket handshake to the upstream and passes bytes both ways after its 101
- S-0056 portcullis refuses a WebSocket handshake without a session or from an origin outside cors.origin, before the upstream
- S-0057 An idle WebSocket through portcullis closes at its application's websocket.idleTimeout, and an active one outlives its session
- S-0058 The integration harness opens a WebSocket through portcullis to an echo upstream that verifies the internal JWT
- S-0059 The application-developer guide says what an upstream receives on a WebSocket upgrade through portcullis and what it must do itself

## Notes

Why now: spotter, a sibling project at `../spotter`, is the first application that needs it. Its dashboard talks JSON-RPC 2.0 over one long-lived WebSocket to a Rust (axum) upstream, and it plans to use authstar as its identity mechanism when its second user is onboarded. Until upgrades pass through, spotter cannot sit behind portcullis. Spotter's view of authstar as a client is in `../spotter/design/system/identity.md`. This epic was requested by the operator from a spotter session on 2026-11-28.

A decision spotter needs: story 011a says a connection is not closed when the session expires or the user logs out, and the one token attached at the handshake expires after 60 seconds. An upstream therefore cannot learn from the connection that its user has lost access. Decide one of:

- portcullis closes the connection when the session ends or at a maximum connection age; or
- the upstream is told to require its client to renew over HTTP at an interval, and the documentation says so.

Spotter's working assumption is the second.

Out of scope, though spotter noticed each as a gap: a Rust client library for verifying the internal JWT (spotter verifies it with its own code), an `aud` claim on the internal JWT, and the `/_authstar/me/account` endpoint.
- 2026-11-28T04:54:11Z: moved to ready: follows S-0055, which moved to ready
- 2026-11-28T04:54:19Z: moved to in-progress: follows S-0055, which moved to in-progress
- 2026-11-28T23:40:18Z: moved to review: follows S-0058, which moved to review
- 2026-11-28T23:47:44Z: moved to done: follows S-0059, which moved to done
