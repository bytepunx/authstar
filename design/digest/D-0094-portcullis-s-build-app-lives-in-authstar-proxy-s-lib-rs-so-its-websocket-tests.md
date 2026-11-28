---
id: D-0094
title: Portcullis's build_app lives in authstar-proxy's lib.rs, so its WebSocket tests serve exactly the app the binary serves, behind the real gate
kind: decision
sources: [S-0055]
topics: [portcullis, rust, websocket]
paths: [portcullis/crates/authstar-proxy/src/lib.rs, portcullis/crates/authstar-proxy/src/main.rs, portcullis/crates/authstar-proxy/tests/websocket_tests.rs]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0094 Portcullis's build_app lives in authstar-proxy's lib.rs, so its WebSocket tests serve exactly the app the binary serves, behind the real gate

S-0055 moved `build_app` from `portcullis/crates/authstar-proxy/src/main.rs` to `portcullis/crates/authstar-proxy/src/lib.rs`, unchanged. `tests/websocket_tests.rs` builds its server with it, so a WebSocket test runs through the same router, auth gate, and proxy the binary does, rather than a test-only assembly.

S-0055's narrative records it under Decisions: "build_app moved from main.rs to lib.rs unchanged, so the WebSocket tests serve exactly the app the binary serves, behind the real gate."

A test that needs the whole portcullis app calls `build_app` from the library; a change to how the app is assembled goes in `lib.rs`, not `main.rs`.
