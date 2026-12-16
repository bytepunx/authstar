---
id: T-0518
type: task
nature: feature
title: The Rust crate passes every conformance vector at the vector's time, and a test fails when portcullis mints a claim the vectors lack
status: done
parent: S-0127
owner: bytepunx
created: 2026-12-16T05:57:31Z
updated: 2026-12-16T07:03:28Z
transitions:
  - to: ready
    at: 2026-12-16T07:00:13Z
    by: agent-S-0127
  - to: in-progress
    at: 2026-12-16T07:00:13Z
    by: agent-S-0127
  - to: done
    at: 2026-12-16T07:03:28Z
    by: agent-S-0127
stream: S-0127
tags: [clients, rust, testing]
touches: [clients/rust/src/verify.rs, clients/rust/src/lib.rs, clients/rust/tests/conformance.rs]
after: [T-0516]
usage:
  source: log
  seconds: 195
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 35
      output: 12160
      cache_read: 2658043
      cache_write: 49190
      cost: 1.0946
---
# T-0518 The Rust crate passes every conformance vector at the vector's time, and a test fails when portcullis mints a claim the vectors lack

## Work

Let the Rust crate verify at a time the caller gives, beside `verify_internal_jwt`, which keeps reading the clock. Add it without changing an existing signature.

Write `clients/rust/tests/conformance.rs`. It reads `clients/conformance/jwks.json` and `vectors.json` as `StaticKeys` and vectors, verifies each at its time against its expected tenant, and checks the claims or the reason code the vector names. A second test mints a token with `sign_internal` from portcullis's claims type with every field set, and fails when it carries a claim no vector's expected claims hold: the drift guard of the story's third criterion.

It waits for T-0516, whose vectors it reads.

## Done when

- `scripts/test.sh clients/rust` passes with the conformance tests, and clippy is clean.
- Removing a claim from the valid vector's expected claims makes the drift test fail.

## Notes
