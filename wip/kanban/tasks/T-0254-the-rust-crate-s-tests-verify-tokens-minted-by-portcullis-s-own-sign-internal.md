---
id: T-0254
type: task
nature: feature
title: The Rust crate's tests verify tokens minted by portcullis's own sign_internal, so the two cannot drift unnoticed
status: done
parent: S-0054
owner: bytepunx
created: 2026-11-28T04:55:46Z
updated: 2026-11-29T13:53:35Z
transitions:
  - to: ready
    at: 2026-11-29T13:49:46Z
    by: agent-S-0054
  - to: in-progress
    at: 2026-11-29T13:49:46Z
    by: agent-S-0054
  - to: done
    at: 2026-11-29T13:53:35Z
    by: agent-S-0054
stream: S-0054
tags: [clients, rust, portcullis]
touches: [clients/rust/Cargo.toml, clients/rust/Cargo.lock, clients/rust/tests/portcullis_tokens.rs]
after: [T-0253]
usage:
  source: log
  seconds: 229
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 26
      output: 10121
      cache_read: 2343084
      cache_write: 36237
      cost: 0.9137
---
# T-0254 The Rust crate's tests verify tokens minted by portcullis's own sign_internal, so the two cannot drift unnoticed

## Work

Add `authstar-middleware` to the crate's dev-dependencies by path, `../../portcullis/crates/authstar-middleware`, with no version. Cargo drops a path-only dev-dependency when a crate is packaged, so this holds whether or not TH-0108 publishes the crate.

`tests/portcullis_tokens.rs` mints each token with portcullis's own code:

- keys from `EcKeyPair` and its `to_jwk`
- claims from `allow_claims`, `degraded_claims`, and `api_key_claims`
- the token from `sign_internal`, with a tenant slug.

It verifies each with the crate against a key set built from those JWKs:

- a valid token, whose claims equal those portcullis signed, `tenant` included
- an expired one, its `exp` set in the past before signing
- a wrong tenant
- an unknown `kid`, signed by a second keypair the set lacks
- a non-ES256 `alg`, a token with the same claims signed HS256
- a degraded token, which verifies with `Degraded` and empty `roles`, `permissions`, and `organizationMemberships`.

A new claim portcullis adds to `InternalClaims` then fails the claims-equal case here until the crate carries it.

This task waits for T-0253 because both change `Cargo.toml` and `Cargo.lock`. It reads only T-0252's verifier.

## Done when

- `cargo test` in `clients/rust` runs and passes all six cases against tokens `sign_internal` minted
- `flai check --strict` and the markdown lint pass

## Notes
