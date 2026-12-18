---
id: D-0087
title: Portcullis's WebSocket origin check leaves an upgrade on a host it does not resolve to the gate, which answers 404, rather than refusing it 403
kind: decision
sources: [S-0056, T-0238]
topics: [portcullis, rust, websocket, security]
paths: [portcullis/crates/authstar-middleware/src/cors.rs, portcullis/crates/authstar-middleware/src/gate.rs, design/stories/proxy/011a-websocket-upgrade-and-passthrough.md]
date: 2026-11-28
status: absorbed
absorbed_by: "docs/developers/index.md#what-portcullis-refuses-before-your-upstream"
asked_again: []
cited: []
---

# D-0087 Portcullis's WebSocket origin check leaves an upgrade on a host it does not resolve to the gate, which answers 404, rather than refusing it 403

The `Origin` check on a WebSocket handshake, in portcullis's CORS layer (`cors.rs`), runs before the auth gate. It judges an `Origin` against the resolved application's `cors.origin` and its own origin. When the request's host resolves to no application, there is nothing to judge against, so the check passes the request on and the gate answers `404` as it does for any unknown host.

S-0056's narrative records this under Decisions, for T-0238: "An upgrade on a host portcullis does not resolve is left to the gate (which answers 404), not refused by the origin check."

Story 011a's Origin criterion states the rule for a resolved application, but not this case. A later change to the check keeps an unknown host's answer the gate's `404`.

Sources: S-0056 (narrative `wip/archive/agents/S-0056.md`, Decisions), T-0238; `design/stories/proxy/011a-websocket-upgrade-and-passthrough.md` § Acceptance Criteria › Handshake.
