---
id: D-0086
title: "A WebSocket handshake test that expects 401 sends Accept: application/json: with no Accept header portcullis treats the handshake as a browser's and answers the gate's 302 login redirect"
kind: decision
sources: [S-0056, T-0239, S-0058, T-0248]
topics: [portcullis, rust, websocket, testing, integration, shell]
paths: [portcullis/crates/authstar-middleware/tests/integration_tests.rs, design/stories/proxy/014-browser-client-detection.md, design/stories/proxy/011a-websocket-upgrade-and-passthrough.md, integration/scripts/ws-client.mjs, integration/scripts/scenario-golden-path.sh]
date: 2026-11-28
status: absorbed
absorbed_by: "docs/developers/index.md#what-portcullis-refuses-before-your-upstream"
asked_again: []
cited: []
---

# D-0086 A WebSocket handshake test that expects 401 sends Accept: application/json: with no Accept header portcullis treats the handshake as a browser's and answers the gate's 302 login redirect

An unauthenticated WebSocket handshake reaches portcullis's auth gate like any request, so Story 014's browser detection applies to it. A request with no `Accept` header counts as a browser's. The gate answers it with a `302` to the login page, not a `401`.

S-0056's narrative records this under Decisions, for T-0239: "A handshake with no session and no Accept header gets the gate's login redirect (302), not a 401, because Story 014 treats a request with no Accept as a browser. So the 401 cases send Accept: application/json, and a separate test pins the 302. The upstream gets nothing in either case."

A later WebSocket test, such as one for S-0057's idle timeout or S-0058's harness client, sends `Accept: application/json` when it expects a `401`. It expects a `302` when it sends no `Accept`.

S-0058 (accepted 2026-11-28) met the same rule in the golden path's client, and one more refusal beside it. Its narrative, for T-0248: "The scenario's client does a raw node:net handshake (T-0248): it must set Cookie and Origin and read a non-101 status. A no-session handshake is refused with 302 to the loginUrl (gate.rs redirect_to_login), a foreign Origin with 403 (cors.rs), so the step checks for no 101 and names the code it got." So a harness or test client that must see a refusal sets its own `Cookie` and `Origin` headers, which a stock WebSocket client may not let it, and expects `302` for no session and `403` for a foreign origin.

Sources: S-0056 (narrative `wip/archive/agents/S-0056.md`, Decisions), T-0239; S-0058 (`wip/archive/agents/S-0058.md` § Decisions), T-0248; `design/stories/proxy/014-browser-client-detection.md` § Acceptance Criteria.
