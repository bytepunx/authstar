---
id: T-0434
type: task
nature: feature
title: clients/rust/Cargo.lock takes signet-client 0.7.2, as portcullis's authstar-config asks since S-0083 (I-0082)
status: done
parent: S-0092
owner: alex
created: 2026-12-07T22:20:50Z
updated: 2026-12-07T22:22:25Z
transitions:
  - to: ready
    at: 2026-12-07T22:20:58Z
    by: agent-S-0092
  - to: in-progress
    at: 2026-12-07T22:20:58Z
    by: agent-S-0092
  - to: done
    at: 2026-12-07T22:22:25Z
    by: agent-S-0092
stream: S-0092
tags: []
touches: [clients/rust/Cargo.lock]
usage:
  source: log
  seconds: 87
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 3
      output: 407
      cache_read: 186915
      cache_write: 2982
      cost: 0.0681
---

# T-0434 clients/rust/Cargo.lock takes signet-client 0.7.2, as portcullis's authstar-config asks since S-0083 (I-0082)

## Work

`clients/rust` takes `portcullis/crates/authstar-config` by path, and its `Cargo.toml` asks for `signet-client` 0.7.2 since S-0083, but main's `clients/rust/Cargo.lock` still pins 0.6.0. `cargo fetch` in `clients/rust`, as `scripts/install.sh` runs it, rewrites the lock to 0.7.2. Commit that regenerated lock, so no worktree's install or cargo test leaves it changed (I-0082). It waits for no other task and shares no path with one.

## Done when

- `clients/rust/Cargo.lock` pins `signet-client` 0.7.2, and `cargo fetch` in `clients/rust` leaves it unchanged.
- The `authstar-client` tier passes.
- I-0082 is closed naming this task.

## Notes
