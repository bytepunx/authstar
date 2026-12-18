---
id: D-0194
title: "authstar-client verifies per tenant through a separate TenantKeySource trait and verify_internal_jwt_per_tenant beside the unchanged KeySource and verify_internal_jwt, so the existing API does not break; its axum layer has no per-tenant mode yet"
kind: decision
sources: [S-0131, T-0527, T-0528]
topics: [authstar-client, rust, jwt, clients]
paths: [clients/rust/src/tenant.rs, clients/rust/src/verify.rs, clients/rust/src/lib.rs, clients/rust/src/actix.rs, clients/rust/src/axum.rs, clients/rust/tests/per_tenant.rs]
date: 2026-12-18
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0194 authstar-client verifies per tenant through a separate TenantKeySource trait and verify_internal_jwt_per_tenant beside the unchanged KeySource and verify_internal_jwt, so the existing API does not break; its axum layer has no per-tenant mode yet

S-0131 gave the Rust crate `authstar-client` (`clients/rust`) a per-tenant key source, so one upstream can verify tokens for many tenants. It added the new mode beside the old one rather than changing it. Its narrative's Decisions, for T-0527: "a separate TenantKeySource trait and verify_internal_jwt_per_tenant[_at] beside the unchanged KeySource and verify_internal_jwt, so the existing API does not break. A tenant that is not a slug is MissingClaim, as in TypeScript; the resolver's domain is also checked to stay a plain host."

The actix-web middleware it added (T-0528) has both modes: "InternalJwt has new (one tenant) and per_tenant modes. axum.rs gains no per-tenant mode here, since no criterion asks for it."

So a story that extends the crate adds to it the same way, beside what exists, as `verify_internal_jwt_at` was added beside `verify_internal_jwt` (D-0188). A story that needs per-tenant verification in the axum layer adds that mode itself: S-0131 left it out.

Source: S-0131 (`wip/archive/agents/S-0131.md` § Decisions), T-0527, T-0528.
