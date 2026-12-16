---
id: T-0516
type: task
nature: feature
title: clients/conformance states the client contract and holds vectors minted by portcullis's sign_internal
status: done
parent: S-0127
owner: bytepunx
created: 2026-12-16T05:57:11Z
updated: 2026-12-16T06:59:20Z
transitions:
  - to: ready
    at: 2026-12-16T06:52:59Z
    by: agent-S-0127
  - to: in-progress
    at: 2026-12-16T06:52:59Z
    by: agent-S-0127
  - to: done
    at: 2026-12-16T06:59:20Z
    by: agent-S-0127
stream: S-0127
tags: [clients, testing]
touches: [clients/conformance/README.md, clients/conformance/jwks.json, clients/conformance/vectors.json, clients/rust/examples/conformance.rs]
usage:
  source: log
  seconds: 381
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 47
      output: 16284
      cache_read: 3559571
      cache_write: 65874
      cost: 1.4659
---
# T-0516 clients/conformance states the client contract and holds vectors minted by portcullis's sign_internal

## Work

Write the contract every authstar client keeps in `clients/conformance/README.md`, as the story's first criterion lists it. Take each rule from what the TypeScript core and the Rust crate do today and from `clients/README.md`, and give one reason code per refusal: `malformed`, `expired`, `signature-invalid`, `unknown-kid`, `wrong-algorithm`, `wrong-tenant`, `missing-claim`, and `key-resolution-failed`, spelt as the two clients spell them now. Say there how a vector is read: its fields, its time, and how a client compares claims.

Write a generator, `clients/rust/examples/conformance.rs`, that mints the vectors with portcullis's own `sign_internal`, which the crate already reaches as a dev-dependency, and writes `jwks.json` and `vectors.json`. Cover every case the story's second criterion lists. The forged and unknown-`kid` cases use a second key the JWKS leaves out. Give each vector a fixed time to verify at, so the files never expire. The keys are test keys made for the vectors, not secrets.

This task waits for none: it shares the first layer with T-0517, the Docker runner, and no path with it.

## Done when

- `cargo run --example conformance` in `clients/rust` writes the two files, and the committed files are its output.
- The README states every rule of the story's first criterion and how to read a vector.
- `flai test` passes on the touched paths.

## Notes
