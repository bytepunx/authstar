---
id: D-0086
title: "A WebSocket handshake test that expects 401 sends Accept: application/json: with no Accept header portcullis treats the handshake as a browser's and answers the gate's 302 login redirect"
kind: decision
sources: [S-0056, T-0239]
topics: [portcullis, rust, websocket, testing]
paths: [portcullis/crates/authstar-middleware/tests/integration_tests.rs, design/stories/proxy/014-browser-client-detection.md, design/stories/proxy/011a-websocket-upgrade-and-passthrough.md]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0086 A WebSocket handshake test that expects 401 sends Accept: application/json: with no Accept header portcullis treats the handshake as a browser's and answers the gate's 302 login redirect

An unauthenticated WebSocket handshake reaches portcullis's auth gate like any request, so Story 014's browser detection applies to it. A request with no `Accept` header counts as a browser's. The gate answers it with a `302` to the login page, not a `401`.

S-0056's narrative records this under Decisions, for T-0239: "A handshake with no session and no Accept header gets the gate's login redirect (302), not a 401, because Story 014 treats a request with no Accept as a browser. So the 401 cases send Accept: application/json, and a separate test pins the 302. The upstream gets nothing in either case."

A later WebSocket test, such as one for S-0057's idle timeout or S-0058's harness client, sends `Accept: application/json` when it expects a `401`. It expects a `302` when it sends no `Accept`.

Sources: S-0056 (narrative `wip/archive/agents/S-0056.md`, Decisions), T-0239; `design/stories/proxy/014-browser-client-detection.md` § Acceptance Criteria.
