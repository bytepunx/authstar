---
id: T-0235
type: task
nature: feature
title: After the upstream's 101, portcullis copies bytes both ways and closes each side when the other closes
status: done
parent: S-0055
owner: bytepunx
created: 2026-11-28T04:46:18Z
updated: 2026-11-28T05:10:08Z
transitions:
  - to: ready
    at: 2026-11-28T05:03:48Z
    by: agent-S-0055
  - to: in-progress
    at: 2026-11-28T05:03:48Z
    by: agent-S-0055
  - to: done
    at: 2026-11-28T05:10:08Z
    by: agent-S-0055
stream: S-0055
tags: [portcullis]
touches: [portcullis/crates/authstar-proxy/src/proxy/websocket.rs, portcullis/crates/authstar-proxy/tests/websocket_tests.rs]
after: [T-0234]
usage:
  source: log
  seconds: 380
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 30
      output: 11276
      cache_read: 2589249
      cache_write: 67353
      cost: 1.2376
---
# T-0235 After the upstream's 101, portcullis copies bytes both ways and closes each side when the other closes

## Work

In `proxy/websocket.rs`, once the client's `101` is sent, take the upgraded client connection (`hyper::upgrade::on` on the inbound request) and the upgraded upstream connection, and copy bytes between them in both directions with no framing and no buffering of a whole message (`tokio::io::copy_bidirectional`, or two copies under one `select!`). When one side closes or errors, shut down the other, so no half-open pair is left; log the end at `debug` with the bytes each way and no payload. Keep the copy loop in one function that a later story can wrap with an idle timeout (S-0057).

Extend `tests/websocket_tests.rs` with a real WebSocket echo upstream: text and binary messages in both directions, a message the upstream sends first, a client close that reaches the upstream, and an upstream close that reaches the client.

Waits for T-0234, which writes the module and the test harness this task extends.

## Done when

- Text and binary messages cross portcullis both ways in a test, including one the upstream sends unprompted
- A close from either side ends both connections, each shown by a test
- `cargo test --workspace` and `cargo clippy --workspace --all-targets -- -D warnings` pass in `portcullis/`

## Notes
