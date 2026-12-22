---
id: T-0603
type: task
nature: remediation
title: The authstar-client test tier format-checks the crate as CI does
status: done
parent: S-0145
owner: alex
created: 2026-12-22T12:12:30Z
updated: 2026-12-22T12:15:19Z
transitions:
  - to: ready
    at: 2026-12-22T12:14:41Z
    by: agent-S-0145
  - to: in-progress
    at: 2026-12-22T12:14:41Z
    by: agent-S-0145
  - to: done
    at: 2026-12-22T12:15:19Z
    by: agent-S-0145
stream: S-0145
tags: []
touches: [scripts/test.sh, scripts/README.md, docs/contributors/index.md]
after: [T-0602]
usage:
  source: log
  seconds: 38
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 12
      output: 1972
      cache_read: 816591
      cache_write: 12573
      cost: 0.3034
  strategic:
    - kind: orchestrator
      seconds: 7
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 0
          output: 10
          cache_read: 32281
          cache_write: 837
          cost: 0.0365
---
# T-0603 The authstar-client test tier format-checks the crate as CI does

## Work

Add `cargo fmt --check` to the `clients/rust` branch of `scripts/test.sh`, so the `authstar-client` tier that `flai test` and the close-out select for any change under `clients/rust/` runs the build, tests, clippy, and format check that CI's `rust-client` job runs. Its lack let the unformatted files pass the close-out and fail CI. Update the descriptions of the tier in the header of `scripts/test.sh`, in `scripts/README.md`, and in `docs/contributors/index.md`. Waits for T-0602: the new gate fails until the crate is formatted.

## Done when

- `scripts/test.sh clients/rust` runs `cargo fmt --check` and fails on an unformatted crate file.
- `flai test` on the changed paths passes.
- The three descriptions name the format check.

## Notes
