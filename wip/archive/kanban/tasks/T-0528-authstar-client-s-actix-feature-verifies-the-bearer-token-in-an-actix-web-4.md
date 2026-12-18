---
id: T-0528
type: task
nature: feature
title: authstar-client's actix feature verifies the Bearer token in an actix-web 4 middleware and hands the claims to an extractor
status: done
parent: S-0131
owner: bytepunx
created: 2026-12-16T05:59:24Z
updated: 2026-12-17T20:58:57Z
transitions:
  - to: ready
    at: 2026-12-17T20:52:33Z
    by: agent-S-0131
  - to: in-progress
    at: 2026-12-17T20:52:33Z
    by: agent-S-0131
  - to: done
    at: 2026-12-17T20:58:57Z
    by: agent-S-0131
stream: S-0131
tags: [clients, rust, actix]
touches: [clients/rust/Cargo.toml, clients/rust/Cargo.lock, clients/rust/src/lib.rs, clients/rust/src/actix.rs, clients/rust/tests/actix_layer.rs]
after: [T-0527]
usage:
  source: log
  seconds: 384
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 35
      output: 11479
      cache_read: 3152772
      cache_write: 70721
      cost: 1.3701
---
# T-0528 authstar-client's actix feature verifies the Bearer token in an actix-web 4 middleware and hands the claims to an extractor

## Work

Add an `actix` feature, off by default, with `actix-web` 4 as an optional dependency. Write `clients/rust/src/actix.rs`: a middleware, built from any `KeySource` and an expected tenant or the per-tenant mode of T-0527, that verifies the `Authorization: Bearer` token and stores the claims in the request's extensions, and a `Claims` extractor that reads them. It answers as `src/axum.rs` does: 401 with `WWW-Authenticate: Bearer`, 503 on `KeyResolutionFailed`, a degraded token passed on. Give it a doctest example, as `axum.rs` has.

Test it in `tests/actix_layer.rs` for each case the story's third criterion lists.

It waits for T-0527, which changes `Cargo.toml`, `Cargo.lock`, and `lib.rs` before it and whose per-tenant mode the middleware accepts.

## Done when

- `scripts/test.sh clients/rust` passes with the doctest, clippy clean.
- `cargo +1.78 check --all-features` passes; if actix-web 4 needs a newer Rust, the task says so in its Notes and the story's thread before raising `rust-version`.

## Notes
