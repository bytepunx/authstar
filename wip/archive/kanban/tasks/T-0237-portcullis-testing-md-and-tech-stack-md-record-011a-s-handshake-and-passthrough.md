---
id: T-0237
type: task
nature: feature
title: portcullis/TESTING.md and tech-stack.md record 011a's handshake and passthrough and the crates they add
status: done
parent: S-0055
owner: bytepunx
created: 2026-11-28T04:46:33Z
updated: 2026-11-28T05:18:22Z
transitions:
  - to: ready
    at: 2026-11-28T05:16:20Z
    by: agent-S-0055
  - to: in-progress
    at: 2026-11-28T05:16:20Z
    by: agent-S-0055
  - to: done
    at: 2026-11-28T05:18:22Z
    by: agent-S-0055
stream: S-0055
tags: [portcullis, docs]
touches: [portcullis/TESTING.md, design/tech/tech-stack.md, portcullis/crates/authstar-proxy/src/proxy/mod.rs]
after: [T-0236]
usage:
  source: log
  seconds: 122
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 19
      output: 7322
      cache_read: 1681221
      cache_write: 43733
      cost: 0.8036
---
# T-0237 portcullis/TESTING.md and tech-stack.md record 011a's handshake and passthrough and the crates they add

## Work

In `portcullis/TESTING.md`, change the 011a row of the coverage table to the handshake and passthrough implemented, naming `tests/websocket_tests.rs` and what it covers, update the test counts, and narrow the 011a paragraph under the deferred stories to what is still to come: the origin check (S-0056) and the idle timeout (S-0057). Replace the "Deferred" doc comment on `proxy_handler` with one that names the upgrade path. In `design/tech/tech-stack.md`'s portcullis section, record each crate the story added, its version, and why.

Waits for T-0236, so the test list and counts are final.

## Done when

- `portcullis/TESTING.md` and `proxy_handler`'s doc comment describe the upgrade path as built, and the counts match `cargo test --workspace`
- `design/tech/tech-stack.md` names every crate S-0055 added
- `flai check --strict` and the markdown lint pass

## Notes
