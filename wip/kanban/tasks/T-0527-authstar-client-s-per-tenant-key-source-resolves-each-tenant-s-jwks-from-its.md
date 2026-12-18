---
id: T-0527
type: task
nature: feature
title: authstar-client's per-tenant key source resolves each tenant's JWKS from its domain, and a shared service verifies without one expected tenant
status: done
parent: S-0131
owner: bytepunx
created: 2026-12-16T05:59:17Z
updated: 2026-12-17T20:52:21Z
transitions:
  - to: ready
    at: 2026-12-17T20:44:49Z
    by: agent-S-0131
  - to: in-progress
    at: 2026-12-17T20:44:49Z
    by: agent-S-0131
  - to: done
    at: 2026-12-17T20:52:21Z
    by: agent-S-0131
stream: S-0131
tags: [clients, rust]
touches: [clients/rust/Cargo.toml, clients/rust/Cargo.lock, clients/rust/src/lib.rs, clients/rust/src/verify.rs, clients/rust/src/tenant.rs, clients/rust/tests/per_tenant.rs]
usage:
  source: log
  seconds: 452
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 61
      output: 25056
      cache_read: 4894817
      cache_write: 102836
      cost: 2.1668
---
# T-0527 authstar-client's per-tenant key source resolves each tenant's JWKS from its domain, and a shared service verifies without one expected tenant

## Work

Write `clients/rust/src/tenant.rs`, a `KeySource` that reads the unverified `tenant` header, checks it is a slug as `perTenantJwksKeyProvider` in `clients/typescript/core/src/key-providers.ts` does, asks a resolver the caller gives (an async function from tenant slug to an optional domain) for the tenant's domain, and keys a `JwksKeys` per tenant on `https://authstar.<domain>/.well-known/jwks.json`, kept for the life of the source. An unknown tenant or a resolver error is `KeyResolutionFailed`.

Give `verify.rs` a way to verify with this source and no expected tenant: the key belongs to the token's own tenant, so the header's `tenant` stands, as ADR-0091 explains. Keep `verify_internal_jwt`'s signature.

Test it in `tests/per_tenant.rs` against a local HTTPS server with a test certificate: two tenants each with their own key, a token of one verified with the other's domain refused, a tenant value with a dot or slash refused before any fetch, and an unknown tenant.

This task waits for none.

## Done when

- `scripts/test.sh clients/rust` passes, clippy clean.
- `cargo +1.78 check --all-features` still passes, as CI's MSRV job runs it.

## Notes
