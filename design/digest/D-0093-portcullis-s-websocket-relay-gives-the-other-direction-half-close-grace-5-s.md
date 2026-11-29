---
id: D-0093
title: Portcullis's WebSocket relay gives the other direction HALF_CLOSE_GRACE (5 s) after one side ends its stream, then drops both connections, so no half-open pair is left
kind: decision
sources: [S-0055]
topics: [portcullis, websocket, rust]
paths: [portcullis/crates/authstar-proxy/src/proxy/websocket.rs, portcullis/crates/authstar-proxy/tests/websocket_tests.rs, design/stories/proxy/011a-websocket-upgrade-and-passthrough.md]
date: 2026-11-28
status: absorbed
absorbed_by: "docs/developers/index.md#what-portcullis-closes"
asked_again: []
cited: []
---

# D-0093 Portcullis's WebSocket relay gives the other direction HALF_CLOSE_GRACE (5 s) after one side ends its stream, then drops both connections, so no half-open pair is left

Once the upstream answers `101`, portcullis relays bytes both ways in `portcullis/crates/authstar-proxy/src/proxy/websocket.rs`. When one side ends its stream, the relay gives the remaining direction `HALF_CLOSE_GRACE`, 5 seconds, to finish, then drops both connections.

S-0055's narrative records it under Decisions: "The relay gives the remaining direction HALF_CLOSE_GRACE (5s) after one side ends its stream, then drops both connections. copy_bidirectional alone would wait forever for a peer that never ends its side, which leaves a half-open pair."

This is how portcullis meets Story 011a's criterion that either side's close propagates (`design/stories/proxy/011a-websocket-upgrade-and-passthrough.md` § Passthrough); the story does not name the grace.
