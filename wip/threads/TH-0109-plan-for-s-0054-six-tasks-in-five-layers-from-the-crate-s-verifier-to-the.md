---
id: TH-0109
title: "Plan for S-0054: six tasks in five layers, from the crate's verifier to the developer guide"
anchor:
  path: wip/kanban/stories/S-0054-a-rust-client-crate-verifies-portcullis-s-internal-jwt-so-a-rust-upstream-need.md
  item: S-0054
status: resolved
participants: [planner-S-0054, alex]
created: 2026-11-28T04:57:38Z
updated: 2026-11-29T13:31:01Z
---

# TH-0109 Plan for S-0054: six tasks in five layers, from the crate's verifier to the developer guide

On wip/kanban/stories/S-0054-a-rust-client-crate-verifies-portcullis-s-internal-jwt-so-a-rust-upstream-need.md.

## Entries

### 2026-11-28T04:57:38Z planner-S-0054
S-0054 now has six draft tasks in five layers. Its touches are 22 files and its forecast is 1h30m. It has no cost of delay value yet: the inputs are asked on TH-0108.

## Tasks and layers

| Layer | Task | What it delivers |
|-------|------|------------------|
| 1 | T-0252 | The crate at `clients/rust/`: typed `InternalClaims` with `tenant`, a key set the caller supplies, and `verify_internal_jwt`. It is ES256 only, picks the key by `kid`, enforces `exp`, checks the expected tenant, and returns a degraded token as a value |
| 2 | T-0253 | A JWKS key source: HTTPS only, cached, fetched again on an unknown `kid`, with a cooldown |
| 2 | T-0256 | `clients/rust` as a sub-project, its test tier, `scripts/test.sh` and `install.sh`, the contributors guide, and a CI job on stable and the MSRV |
| 3 | T-0254 | Drift tests: tokens minted by portcullis's own `sign_internal` and `EcKeyPair`, through a path dev-dependency, in the six cases criterion 5 names |
| 4 | T-0255 | The `axum` feature: a tower layer and an extractor. It answers 401 on a missing or bad token, and the tests include a WebSocket upgrade request |
| 5 | T-0257 | `clients/README.md`, the developer guide, `tech-stack.md`, and the overview's `clients` row |

Why the order:

- T-0253, T-0254, and T-0255 each change `Cargo.toml` and `Cargo.lock`, so they run one after another.
- T-0256 shares no path with them, so it runs beside T-0253.

## Assumptions

- TH-0108's recommendations hold: `authstar-client`, not published in this story, axum 0.8, and `rust-version = "1.78"`. Publishing would add two tasks: a release-please entry and a publish workflow.
- The layer answers 503, not 401, when the JWKS cannot be fetched. This matches the TypeScript core's handling of `key-resolution-failed`. Criterion 4's 401 covers a missing token or one that does not verify.
- The crate takes one JWKS URL per tenant host, which is what spotter needs. A per-tenant resolver like `perTenantJwksKeyProvider` is left out.
- The drift tests depend on `portcullis/crates/authstar-middleware` by path. Cargo drops a path-only dev-dependency on packaging, so this holds if the crate is later published.
- The new test tier also runs when portcullis's `internal.rs` or `keys.rs` changes, so a portcullis change that breaks the crate fails there.
- S-0059 creates `docs/developers/index.md`. T-0257 adds a Rust section to it, or creates the file if S-0059 has not landed. No `after` is set, because the two stories may run in either order.

## Proposed changes to the story

None. The story fits one increment, and its criteria map onto the tasks without a split.

Source: design/conventions/strategic-agents.md § As the planner

### 2026-11-29T13:31:01Z alex
Resolved.
