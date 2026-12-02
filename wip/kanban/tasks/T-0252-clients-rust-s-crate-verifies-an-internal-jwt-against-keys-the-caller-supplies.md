---
id: T-0252
type: task
nature: feature
title: clients/rust's crate verifies an internal JWT against keys the caller supplies and returns typed claims
status: done
parent: S-0054
owner: bytepunx
created: 2026-11-28T04:55:21Z
updated: 2026-11-29T13:43:07Z
transitions:
  - to: ready
    at: 2026-11-29T13:31:56Z
    by: agent-S-0054
  - to: in-progress
    at: 2026-11-29T13:31:56Z
    by: agent-S-0054
  - to: done
    at: 2026-11-29T13:43:07Z
    by: agent-S-0054
stream: S-0054
tags: [clients, rust]
touches: [clients/rust/Cargo.toml, clients/rust/Cargo.lock, clients/rust/src/lib.rs, clients/rust/src/claims.rs, clients/rust/src/error.rs, clients/rust/src/verify.rs, clients/rust/src/keys.rs, clients/rust/.cargo/config.toml, clients/rust/.gitignore]
usage:
  source: log
  seconds: 671
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 61
      output: 24138
      cache_read: 5587883
      cache_write: 86419
      cost: 2.1791
---
# T-0252 clients/rust's crate verifies an internal JWT against keys the caller supplies and returns typed claims

## Work

Create the crate at `clients/rust/`, its own cargo workspace root, apart from portcullis's. Use the name, `publish` setting, edition, and `rust-version` TH-0108 settles; the recommendation is `authstar-client`, `publish = false`, edition 2021, and `rust-version = "1.78"`. Before you fix the name, check with `cargo search authstar-client` that crates.io has no crate by it. If one exists, ask on TH-0108 before you go on, since renaming after spotter depends on it costs more. Record what the search answered in this task's Notes. Depend on `jsonwebtoken` 9, as portcullis does, with `serde` and `serde_json`.

- `claims.rs`: `InternalClaims`, with every claim `clients/README.md` lists and the field names of `portcullis/crates/authstar-middleware/src/jwt/internal.rs`. Add `tenant`, read from the verified protected header, as the TypeScript core does (ADR-0089). `enrichment_status` is an enum with `Ok` and `Degraded`. `roles` and `permissions` are two fields, never merged. Give it `email()`, which returns `sub`, as `getEmail()` does.
- `keys.rs`: a key set the caller supplies, built from a JWKS document or from JWKs, holding ES256 keys by `kid`. It is the trait the JWKS fetcher of the next task implements too.
- `verify.rs`: `verify_internal_jwt(token, keys, expected_tenant)`. It accepts ES256 only. It chooses the key by `kid` and enforces `exp`, with a 5-second leeway as the TypeScript core uses. It reads `tenant` from the protected header, which `jsonwebtoken::Header` does not hold, and refuses a token whose `tenant` is not the expected one. A degraded token verifies and returns its claims.
- `error.rs`: one error type with a reason, as `clients/typescript/core/src/errors.ts` has. Reasons: malformed, expired, signature invalid, unknown kid, wrong algorithm, wrong tenant, missing claim, and key resolution failed.

Unit tests in each module use keys generated in the test. They cover a valid token, an expired one, a wrong tenant, an unknown `kid`, a non-ES256 `alg`, and a degraded token.

This task waits for none: every other task of the story builds on this crate.

## Done when

- The crate's name is checked free on crates.io, or TH-0108 settles another
- `cargo test` and `cargo clippy --all-targets -- -D warnings` pass in `clients/rust`
- A degraded token verifies, with `enrichment_status` `Degraded`, and every refusal above returns its own reason
- `flai check --strict` and the markdown lint pass

## Notes

The name is free on crates.io, checked 2026-11-29: `cargo search authstar-client` listed no crate, and `GET https://crates.io/api/v1/crates/authstar-client` answered 404.
