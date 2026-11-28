---
id: D-0095
title: "A new field on portcullis's ApplicationRuntime touches every file that builds one literally: state.rs, cors.rs's tests, and authstar-proxy's integration, me, webhook, and websocket tests"
kind: decision
sources: [S-0057, T-0241]
topics: [portcullis, rust, configuration, planning, code]
paths: [portcullis/crates/authstar-middleware/src/state.rs, portcullis/crates/authstar-middleware/src/cors.rs, portcullis/crates/authstar-proxy/tests/integration_tests.rs, portcullis/crates/authstar-proxy/tests/me_tests.rs, portcullis/crates/authstar-proxy/tests/webhook_tests.rs, portcullis/crates/authstar-proxy/tests/websocket_tests.rs]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0095 A new field on portcullis's ApplicationRuntime touches every file that builds one literally: state.rs, cors.rs's tests, and authstar-proxy's integration, me, webhook, and websocket tests

`ApplicationRuntime` (`portcullis/crates/authstar-middleware/src/state.rs`) is built as a struct literal, not through a constructor, so adding a field breaks the build of every file that builds one until it names the new field. Predict all of them as touches when a story adds one.

S-0057's T-0241 added `websocket_idle_timeout` to it. Its narrative (`wip/archive/agents/S-0057.md`) records: "T-0241's fork also edited authstar-middleware/src/cors.rs, which builds an ApplicationRuntime literally in a test. task_done widened the touches to it." The planner had predicted the authstar-proxy test files but not `cors.rs`.

On main after S-0057, these files build an `ApplicationRuntime` literally: `authstar-middleware/src/state.rs`, `authstar-middleware/src/cors.rs`, and `authstar-proxy/tests/integration_tests.rs`, `me_tests.rs`, `webhook_tests.rs`, and `websocket_tests.rs`. Check again with a search for `ApplicationRuntime {` under `portcullis/crates` when planning.
