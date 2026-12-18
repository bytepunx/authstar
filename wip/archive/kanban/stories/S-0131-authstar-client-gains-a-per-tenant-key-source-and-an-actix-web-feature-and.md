---
id: S-0131
type: story
nature: feature
title: authstar-client gains a per-tenant key source and an actix-web feature, and publishes to crates.io
status: done
parent: E-0008
owner: bytepunx
created: 2026-12-16T05:59:08Z
updated: 2026-12-18T00:54:29Z
transitions:
  - to: ready
    at: 2026-12-16T08:15:02Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-17T20:44:24Z
    by: agent-S-0131
  - to: review
    at: 2026-12-17T21:04:21Z
    by: agent-S-0131
  - to: in-progress
    at: 2026-12-18T00:28:18Z
    by: flai
  - to: review
    at: 2026-12-18T00:53:22Z
    by: agent-S-0131
  - to: done
    at: 2026-12-18T00:54:29Z
    by: bytepunx
tags: [clients, rust]
topics: [jwt, documentation, release]
touches: [clients/rust/Cargo.toml, clients/rust/Cargo.lock, clients/rust/src/lib.rs, clients/rust/src/verify.rs, clients/rust/src/tenant.rs, clients/rust/tests/per_tenant.rs, clients/rust/src/actix.rs, clients/rust/tests/actix_layer.rs, clients/release-please-config.json, clients/.release-please-manifest.json, ".github/workflows/publish-rust.yml", ".github/workflows/ci.yml", docs/operators/index.md, clients/README.md, docs/developers/index.md, design/tech/tech-stack.md, clients/rust/README.md, design/issues/I-0109-flai-accept-fast-forwarded-main-to-a-story-s-branch-and-removed-its-worktree.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 2712
  priced_by: harness
  turns:
    - day: 2026-12-17
      ceremony: 2
      work: 35
    - day: 2026-12-18
      ceremony: 1
      work: 39
  subagents:
    - type: fork
      runs: 4
      calls: 58
      cost: 4.7327
      last: 2026-12-17T20:59:35Z
  models:
    - model: claude-opus-5-5
      input: 304
      output: 100268
      cache_read: 27538493
      cache_write: 617724
      cost: 11.9676
  strategic:
    - kind: orchestrator
      seconds: 58
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 23
          output: 175
          cache_read: 763097
          cache_write: 159164
          cost: 0.9951
cost_of_delay:
  value: 37.35
  by: planner-E-0008
  at: 2026-12-16T06:09:45Z
forecast:
  duration: 1h15m
  delivery: 2026-12-17T23:58:00Z
  basis: "Its own forecast of 1h15m; 1st in the pull order with an in-progress limit of 2, behind S-0112."
  by: flai
  at: 2026-12-17T20:44:20Z
finalized:
  by: orchestrator
  at: 2026-12-16T06:12:03Z
---
# S-0131 authstar-client gains a per-tenant key source and an actix-web feature, and publishes to crates.io

## Goal

A Rust service verifies the internal JWT with `authstar-client` whatever its shape and framework, and depends on it from crates.io. Today the crate has three gaps `clients/README.md` names: it has no per-tenant resolver like the TypeScript `perTenantJwksKeyProvider`, so a shared service serving every tenant cannot use it; its only framework integration is the `axum` feature, so an actix-web application, the other most used Rust web framework, wires it by hand; and it is `publish = false`, so an upstream depends on it by git or path.

## Acceptance criteria

- [x] A per-tenant key source reads the token's `tenant` header, resolves the tenant's domain through a resolver the caller gives, and fetches `https://authstar.<domain>/.well-known/jwks.json` with the JWKS source's cache, refetch, and cooldown, holding one source per tenant; it refuses a tenant value that is not a slug before it builds a URL, as the TypeScript provider does; and a service using it can verify without naming one expected tenant
- [x] An `actix` feature, off by default, gives actix-web 4 a middleware and an extractor for the claims that answer as the `axum` layer does: 401 with `WWW-Authenticate: Bearer` for a missing or refused token, 503 when the keys cannot be read, a degraded token reaching the handler, and a WebSocket upgrade verified as any request
- [x] Tests cover the per-tenant source against a local HTTPS server, and the actix middleware for a valid, a degraded, an expired, a wrong-tenant, and a missing token, and an upgrade request
- [x] The crate is publishable: `cargo publish --dry-run` passes in CI, it is a release-please component, and a publish workflow publishes it to crates.io on its tag. The crates.io setup the workflow needs is listed in `docs/operators/index.md` as the operator's step
- [x] `clients/README.md` and `docs/developers/index.md` show the per-tenant source, the actix setup, and a crates.io dependency in place of git or path, and `design/tech/tech-stack.md` records each dependency added

## Tasks
- T-0527 authstar-client's per-tenant key source resolves each tenant's JWKS from its domain, and a shared service verifies without one expected tenant
- T-0528 authstar-client's actix feature verifies the Bearer token in an actix-web 4 middleware and hands the claims to an extractor
- T-0529 authstar-client is a release-please component that CI dry-runs and a workflow publishes to crates.io on its tag
- T-0530 clients/README.md and the developers guide show the Rust per-tenant source, the actix setup, and a crates.io dependency

## Notes

Drafted by the planner for E-0008.

### Planning

Tasks and layers:

| Layer | Tasks | Why |
|-------|-------|-----|
| 1 | T-0527 | The per-tenant source and verifying with no fixed tenant |
| 2 | T-0528 | The actix feature; after T-0527 for `Cargo.toml`, `Cargo.lock`, and `lib.rs`, and it takes the per-tenant mode |
| 3 | T-0529, T-0530 | Publishing packages the crate as it ships; the docs show T-0528's code. No path in common |

Touches, and where each came from (none was declared before this plan):

| Touch | Source |
|-------|--------|
| `clients/rust/Cargo.toml`, `Cargo.lock`, `src/lib.rs` | layout: every feature and dependency |
| `clients/rust/src/tenant.rs`, `src/verify.rs`, `tests/per_tenant.rs` | criteria 1 and 3: the source, and verifying with no fixed tenant |
| `clients/rust/src/actix.rs`, `tests/actix_layer.rs` | criteria 2 and 3, laid out as `src/axum.rs` and `tests/axum_layer.rs` |
| `clients/release-please-config.json`, `clients/.release-please-manifest.json`, `.github/workflows/publish-rust.yml`, `.github/workflows/ci.yml`, `docs/operators/index.md` | criterion 4 |
| `clients/README.md`, `docs/developers/index.md`, `design/tech/tech-stack.md` | criterion 5 |

`flai touches suggest` listed the TypeScript packages' `package.json`, CHANGELOG, and `types.ts`, `design/system/overview.md`, `portcullis/TESTING.md`, and `scripts/README.md`. This story changes none of them: the overview's `clients` row names Rust already, and the crate's tier is unchanged. No folder touch: each task names its files.

No `after`: S-0127 also changes `src/verify.rs`, `src/lib.rs`, and `Cargo.toml`, but this story reads nothing S-0127 writes. A trial merge judges the overlap (ADR-0230).

Publishing needs the crate's dev-dependency on portcullis's middleware, a path dependency, to be left out of the published manifest; `cargo publish` strips a dev-dependency with no version. The crate name `authstar-client` must be free on crates.io: the agent checks before the first publish and asks on a thread if it is taken.

Figures:

- Forecast: `flai forecast` gave 41m, the median 114 s per unit of size over 12 done large feature stories, times size 21. Raised to 1h15m. actix-web brings a large dependency tree into a crate held to Rust 1.78, where the lock already needs the fallback resolver (I-0063), so MSRV friction is likely; and the per-tenant tests need a local HTTPS server with a test certificate. The delivery is flai's play-out with the 34 minutes added.
- Cost of delay: 37.35 USD a week, `flai cod`'s share of E-0008's 500 USD a week penalty by this story's forecast. Kept, for the reason S-0127 gives.
- 2026-12-18T00:28:18Z: moved to in-progress: flai serve's kluster deploy of S-0131 failed before its first step, at commit 97f5bba49009
