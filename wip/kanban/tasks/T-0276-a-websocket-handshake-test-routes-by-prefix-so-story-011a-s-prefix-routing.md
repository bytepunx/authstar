---
id: T-0276
type: task
nature: feature
title: A WebSocket handshake test routes by prefix, so Story 011a's prefix-routing criterion is tested and ticked
status: done
parent: S-0059
owner: alex
created: 2026-11-28T23:02:07Z
updated: 2026-11-28T23:08:57Z
transitions:
  - to: ready
    at: 2026-11-28T23:02:17Z
    by: agent-S-0059
  - to: in-progress
    at: 2026-11-28T23:02:17Z
    by: agent-S-0059
  - to: done
    at: 2026-11-28T23:08:57Z
    by: agent-S-0059
stream: S-0059
tags: []
touches: [portcullis/crates/authstar-proxy/tests/websocket_tests.rs, portcullis/TESTING.md, design/stories/proxy/011a-websocket-upgrade-and-passthrough.md]
after: [T-0251]
usage:
  source: log
  seconds: 400
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 32
      output: 235
      cache_read: 1916022
      cache_write: 33125
      cost: 0.7518
---
# T-0276 A WebSocket handshake test routes by prefix, so Story 011a's prefix-routing criterion is tested and ticked

## Work

T-0251 found that no test routes a WebSocket handshake by an application's prefix routes (Story 012): every test in `websocket_tests.rs` runs with empty `routes`. The code routes before the upgrade branch (`proxy/mod.rs`), so this adds a test, not a fix. Add one to `portcullis/crates/authstar-proxy/tests/websocket_tests.rs` in which a handshake on a prefixed path reaches the prefix's upstream and not the default. Name it in `portcullis/TESTING.md`'s WebSocket section, and tick Story 011a's prefix-routing criterion.

It waits for T-0251, which marked Story 011a implemented and left this criterion unticked.

## Done when

- A handshake on a prefixed path is proved to reach the prefix's upstream, and the test passes
- `portcullis/TESTING.md` names it, and Story 011a has every criterion ticked

## Notes
