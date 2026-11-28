---
id: T-0241
type: task
nature: feature
title: An application's config takes websocket.idleTimeout, default 300 seconds, and validation refuses 0
status: backlog
parent: S-0057
owner: bytepunx
created: 2026-11-28T04:47:11Z
updated: 2026-11-28T04:47:11Z
transitions: []
stream: S-0057
tags: [portcullis, configuration]
touches: [portcullis/crates/authstar-config/src/bundle.rs, portcullis/crates/authstar-config/src/validate.rs, portcullis/crates/authstar-middleware/src/state.rs, portcullis/crates/authstar-proxy/tests/integration_tests.rs, portcullis/crates/authstar-proxy/tests/me_tests.rs, portcullis/crates/authstar-proxy/tests/webhook_tests.rs, portcullis/crates/authstar-proxy/tests/websocket_tests.rs]
---
# T-0241 An application's config takes websocket.idleTimeout, default 300 seconds, and validation refuses 0

## Work

In `bundle.rs`, give `ApplicationConfig` an optional `websocket` object (`WebsocketConfig`, camelCase as the rest) with `idleTimeout` in whole seconds, defaulting to 300 when the object or the key is absent; mind that signet delivers numbers as floats, which `struct_json.rs` already turns into integers. In `validate.rs`, refuse `idleTimeout: 0` with an error naming the tenant and the application. Carry the resolved value into `ApplicationRuntime` in `state.rs`, and update every place that builds an `ApplicationRuntime` literally, the tests named in touches among them. Add unit tests: absent object, absent key, a value, a float from signet, and the refusal of `0`.

This task waits for none: it is the first layer, beside the ADR.

## Done when

- The unit tests for the default, a value, and the refusal pass
- `cargo test --workspace` and `cargo clippy --workspace --all-targets -- -D warnings` pass in `portcullis/`

## Notes
