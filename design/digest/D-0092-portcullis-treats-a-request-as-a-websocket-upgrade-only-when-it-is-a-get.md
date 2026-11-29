---
id: D-0092
title: "Portcullis treats a request as a WebSocket upgrade only when it is a GET: another method with upgrade headers takes the plain proxy path, not re-sent upstream as a GET"
kind: decision
sources: [S-0055]
topics: [portcullis, websocket, rust]
paths: [portcullis/crates/authstar-proxy/src/proxy/websocket.rs, portcullis/crates/authstar-proxy/src/proxy/mod.rs, design/stories/proxy/011a-websocket-upgrade-and-passthrough.md]
date: 2026-11-28
status: absorbed
absorbed_by: "docs/developers/index.md#what-your-upstream-receives"
asked_again: []
cited: []
---

# D-0092 Portcullis treats a request as a WebSocket upgrade only when it is a GET: another method with upgrade headers takes the plain proxy path, not re-sent upstream as a GET

Portcullis's upgrade detection, in `portcullis/crates/authstar-proxy/src/proxy/websocket.rs`, requires the method `GET`, as RFC 6455 §4.1 does for a WebSocket opening handshake. A request with `Connection: Upgrade` and `Upgrade: websocket` on any other method is forwarded on the plain HTTP path (Story 011), rather than being re-sent upstream as a `GET`.

S-0055's narrative records it under Decisions: "Upgrade detection requires GET (RFC 6455 §4.1). Another method with upgrade headers takes the plain path, rather than being re-sent upstream as a GET."

Story 011a (`design/stories/proxy/011a-websocket-upgrade-and-passthrough.md`) names the two headers but not the method.
