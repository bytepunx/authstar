---
id: T-0253
type: task
nature: feature
title: The Rust crate fetches a tenant's JWKS over HTTPS, caches it, and fetches again on an unknown kid
status: done
parent: S-0054
owner: bytepunx
created: 2026-11-28T04:55:36Z
updated: 2026-11-29T13:49:32Z
transitions:
  - to: ready
    at: 2026-11-29T13:43:14Z
    by: agent-S-0054
  - to: in-progress
    at: 2026-11-29T13:43:14Z
    by: agent-S-0054
  - to: done
    at: 2026-11-29T13:49:32Z
    by: agent-S-0054
stream: S-0054
tags: [clients, rust]
touches: [clients/rust/Cargo.toml, clients/rust/Cargo.lock, clients/rust/src/lib.rs, clients/rust/src/jwks.rs]
after: [T-0252]
usage:
  source: log
  seconds: 378
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 32
      output: 9235
      cache_read: 3504107
      cache_write: 49590
      cost: 1.2447
---
# T-0253 The Rust crate fetches a tenant's JWKS over HTTPS, caches it, and fetches again on an unknown kid

## Work

Add `jwks.rs`: a key source for one tenant's JWKS URL, `https://<tenant-host>/.well-known/jwks.json` (ADR-0086, ADR-0091). It implements the key-set trait T-0252 writes, so `verify_internal_jwt` takes either.

- It refuses a URL that is not `https://` when it is built.
- It fetches with `reqwest` 0.12, default features off and `rustls-tls` on, so the crate brings no OpenSSL.
- It caches the keys it fetched. On a `kid` the cache lacks, it fetches once more before it answers unknown kid, so a key rotation needs no restart (ADR-0080, ADR-0088).
- It limits refetches, as `jose`'s `createRemoteJWKSet` does with its cooldown, so a stream of tokens with a forged `kid` cannot make it fetch on every request.
- A fetch that fails is the reason key resolution failed, never unknown kid.
- The caller may pass its own `reqwest::Client`.

Tests run against a local mock server, such as `wiremock`. They cover the first fetch, a cached hit with no second fetch, a refetch on a new `kid` after a rotation, the cooldown, a failed fetch, and the refusal of an `http://` URL. Record in this task's Notes how the tests reach a plain-HTTP mock without a plain-HTTP path open to callers.

This task waits for T-0252, whose key-set trait and verifier it plugs into, and whose `Cargo.toml` and `lib.rs` it changes.

## Done when

- `cargo test` and `cargo clippy --all-targets -- -D warnings` pass in `clients/rust`
- A token signed by a key the first fetch lacked verifies after one refetch, with no restart
- `flai check --strict` and the markdown lint pass

## Notes

The tests reach wiremock's plain-HTTP server through `JwksKeys::for_test_server`, a `#[cfg(test)] pub(crate)` constructor that skips the `https://` check and is compiled only into the crate's own unit tests. The public constructors, `new` and `with_client`, refuse any URL that is not `https://`, so a caller has no plain-HTTP path.

The fetcher is behind the default-on `jwks` feature, so `--no-default-features` pulls in no HTTP client. wiremock is held at 0.6.4: 0.6.5 is edition 2024, which Rust 1.78 cannot parse. `cargo check --all-features --locked` passed on Rust 1.78 in a `rust:1.78` container on 2026-11-29.
