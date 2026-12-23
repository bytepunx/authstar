---
id: T-0602
type: task
nature: remediation
title: Format the authstar-client crate so CI's cargo fmt --check passes
status: done
parent: S-0145
owner: alex
created: 2026-12-22T12:12:16Z
updated: 2026-12-22T12:12:45Z
transitions:
  - to: ready
    at: 2026-12-22T12:12:30Z
    by: agent-S-0145
  - to: in-progress
    at: 2026-12-22T12:12:31Z
    by: agent-S-0145
  - to: done
    at: 2026-12-22T12:12:45Z
    by: agent-S-0145
stream: S-0145
tags: []
touches: [clients/rust/examples/conformance.rs, clients/rust/tests/conformance.rs]
usage:
  source: log
  seconds: 14
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 2
      output: 286
      cache_read: 130295
      cache_write: 1790
      cost: 0.0461
  strategic:
    - kind: orchestrator
      seconds: 7
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 1
          output: 11
          cache_read: 32281
          cache_write: 837
          cost: 0.0365
---
# T-0602 Format the authstar-client crate so CI's cargo fmt --check passes

## Work

Run `cargo fmt` over `clients/rust`, the authstar-client crate. CI's `rust-client` job failed at `cargo fmt --check` on `examples/conformance.rs` and `tests/conformance.rs` (run 51048327392); no other file of the crate differs from rustfmt. Waits for nothing.

## Done when

- `cargo fmt --check` in `clients/rust` exits 0.
- `flai test clients/rust` passes.

## Notes
