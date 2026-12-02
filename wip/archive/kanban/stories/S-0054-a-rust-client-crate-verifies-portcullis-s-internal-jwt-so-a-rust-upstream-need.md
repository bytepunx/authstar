---
id: S-0054
type: story
nature: feature
title: A Rust client crate verifies portcullis's internal JWT, so a Rust upstream need not hand-roll it
status: done
owner: alex
created: 2026-11-28T04:41:26Z
updated: 2026-12-02T18:54:30Z
transitions:
  - to: ready
    at: 2026-11-29T13:31:01Z
    by: alex
  - to: in-progress
    at: 2026-11-29T13:31:09Z
    by: agent-S-0054
  - to: review
    at: 2026-12-02T18:07:59Z
    by: agent-S-0054
  - to: done
    at: 2026-12-02T18:54:30Z
    by: alex
blocked:
  - from: 2026-11-29T14:08:26Z
    until: 2026-12-02T17:13:27Z
    reason: awaiting the operator on TH-0127
tags: [clients, rust]
topics: [jwt, documentation]
touches: [clients/rust/Cargo.toml, clients/rust/Cargo.lock, clients/rust/src/lib.rs, clients/rust/src/claims.rs, clients/rust/src/error.rs, clients/rust/src/verify.rs, clients/rust/src/keys.rs, clients/rust/src/jwks.rs, clients/rust/src/axum.rs, clients/rust/tests/portcullis_tokens.rs, clients/rust/tests/axum_layer.rs, system-flow.yaml, scripts/test.sh, scripts/install.sh, scripts/README.md, ".github/workflows/ci.yml", docs/contributors/index.md, clients/README.md, docs/developers/index.md, design/tech/tech-stack.md, design/system/overview.md, clients/rust/.cargo/config.toml, clients/rust/.gitignore, design/issues/I-0063-a-story-s-agent-cannot-write-or-remove-a-file-under-a-cargo-folder-in-its.md, design/issues/summary.md, design/issues/I-0065-portcullis-s-answers-502-when-the-upstream-is-unreachable-can-get-404-the-port.md, design/issues/I-0066-keep-s-slow-request-log-spec-fails-under-host-load-a-fast-request-crosses-its.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 5515
  priced_by: harness
  turns:
    - day: 2026-11-29
      ceremony: 1
      hand_edits: 3
      work: 58
    - day: 2026-12-02
      ceremony: 1
      hand_edits: 2
      work: 80
  models:
    - model: claude-opus-5-5
      input: 474
      output: 135342
      cache_read: 51352104
      cache_write: 726734
      cost: 18.2415
  strategic:
    - kind: planner
      seconds: 536
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 103
          output: 25533
          cache_read: 7331853
          cache_write: 130204
          cost: 3.0191
    - kind: orchestrator
      seconds: 187
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 104
          output: 697
          cache_read: 3111313
          cache_write: 478485
          cost: 3.8624
cost_of_delay:
  inputs:
    time_lost_per_cycle: 15m
    by: alex
    at: 2026-11-29T13:30:49Z
  value: 37.5
  by: alex
  at: 2026-11-29T13:30:55Z
forecast:
  duration: 1h30m
  delivery: 2026-11-29T15:47:00Z
  basis: "Its own forecast of 1h30m; 1st in the pull order with an in-progress limit of 2, behind S-0049."
  by: flai
  at: 2026-11-29T13:30:19Z
finalized:
  by: alex
  at: 2026-11-29T13:30:55Z
---
# S-0054 A Rust client crate verifies portcullis's internal JWT, so a Rust upstream need not hand-roll it

## Goal

A Rust application behind portcullis verifies the internal JWT with a crate from this repository, as a Node application does with `clients/typescript/core` and `clients/typescript/fastify`. Today `clients/` holds TypeScript only, so a Rust upstream writes its own verification. Spotter, the sibling project at `../spotter` with an axum upstream, is the first: it verifies the token with its own code, and epic [E-0006](../epics/E-0006-websocket-upgrades-pass-through-portcullis-so-applications-can-serve-live.md) names a Rust client library as a gap outside its scope.

The crate lives under `clients/rust/`, beside `clients/typescript/`, as `clients/README.md` lays out one top-level directory per language. It verifies what `portcullis/crates/authstar-middleware/src/jwt/internal.rs` mints and treats the cases `clients/README.md` describes as the TypeScript core does.

## Acceptance criteria

- [x] A crate under `clients/rust/` verifies an internal JWT: ES256 only, the key chosen by `kid` from the tenant's JWKS at `https://<tenant-host>/.well-known/jwks.json`, `exp` enforced, and the `tenant` on the protected header checked against the tenant the caller expects (ADR-0089)
- [x] The JWKS is fetched over HTTPS, cached, and fetched again on an unknown `kid`, so a key rotation needs no restart; a caller can also supply keys itself, for tests
- [x] The verified claims are a typed struct with every claim `clients/README.md` lists; `enrichmentStatus: "degraded"` is returned as a value the caller must handle, never as a verification error, and `roles` and `permissions` stay apart
- [x] An axum or tower layer, behind a cargo feature, takes the `Authorization: Bearer` token from a request, verifies it, and hands the claims to the handler, answering 401 when the token is missing or does not verify; it works on a WebSocket upgrade request as on any other
- [x] Tests verify tokens minted by portcullis's own signing code, or fixtures made from it, so the crate and portcullis cannot drift unnoticed: a valid token, an expired one, a wrong tenant, an unknown `kid`, a non-ES256 `alg`, and a degraded token
- [x] `clients/rust` is a sub-project in `system-flow.yaml` with a test tier that `flai test` runs, and `design/tech/tech-stack.md` records each dependency the crate adds
- [x] `clients/README.md` and the application-developer documentation show a Rust upstream verifying the token with the crate

## Tasks
- T-0252 clients/rust's crate verifies an internal JWT against keys the caller supplies and returns typed claims
- T-0253 The Rust crate fetches a tenant's JWKS over HTTPS, caches it, and fetches again on an unknown kid
- T-0254 The Rust crate's tests verify tokens minted by portcullis's own sign_internal, so the two cannot drift unnoticed
- T-0255 The Rust crate's axum feature verifies the Bearer token in a tower layer and hands the claims to the handler, 401 otherwise
- T-0256 clients/rust is a sub-project with a test tier flai test runs, and CI builds it on stable and its rust-version
- T-0257 clients/README.md and the application-developer guide show a Rust upstream verifying the token, and tech-stack.md records the crate's dependencies

## Notes

Requested by the operator on 2026-11-28, with E-0006 (WebSocket upgrades) to be worked first. The two meet in spotter: its dashboard holds one long-lived WebSocket to a Rust upstream, which receives the internal JWT on the upgrade request once E-0006 lands. This story does not wait on E-0006: the token is the same on a plain request.

For the planner and the operator to settle: the crate's name and whether it is published to crates.io, which the release tooling under `clients/` (`release-please-config.json`) would then need; whether the layer targets axum, tower, or both; and the minimum supported Rust version. Not in scope: an `aud` claim on the internal JWT and the `/_authstar/me/account` endpoint, which E-0006 also lists as gaps apart.

No cost of delay inputs are set: they are the operator's.

### Planning

The open choices are asked on TH-0108: the cost of delay inputs, the crate's name, publishing, the framework, and the MSRV. The tasks follow its recommendations: `authstar-client`, not published in this story, an `axum` feature on axum 0.8 with a tower layer and an extractor, and `rust-version = "1.78"`. An answer that differs changes the tasks' words, not their layers. Publishing would add a release-please entry and a publish workflow.

Tasks and layers:

| Layer | Tasks | Why |
|-------|-------|-----|
| 1 | T-0252 | The crate, its claims, and verification against keys the caller supplies |
| 2 | T-0253, T-0256 | The JWKS fetcher builds on T-0252; the sub-project and tier need the crate to exist; they share no path |
| 3 | T-0254 | Drift tests against portcullis's `sign_internal`; after T-0253 for `Cargo.toml` |
| 4 | T-0255 | The axum layer; after T-0254 for `Cargo.toml`, and it uses T-0253's key source |
| 5 | T-0257 | The docs show T-0255's layer and record the dependencies `Cargo.lock` holds by then |

`after`: none. This story reads no output of another open story. S-0059 creates `docs/developers/index.md`, and T-0257 adds to it or creates it, whichever lands first. A trial merge judges the overlap, as ADR-0230 says.

Touches, and where each came from (no touch was declared before this plan):

| Touch | Source |
|-------|--------|
| `clients/rust/Cargo.toml`, `Cargo.lock`, `src/lib.rs`, `src/claims.rs`, `src/error.rs`, `src/verify.rs`, `src/keys.rs`, `src/jwks.rs`, `src/axum.rs` | design: `clients/README.md`'s one directory per language and one crate with features for Rust; criteria 1 to 4 |
| `clients/rust/tests/portcullis_tokens.rs`, `tests/axum_layer.rs` | criteria 4 and 5 |
| `system-flow.yaml`, `scripts/test.sh`, `scripts/install.sh`, `scripts/README.md` | layout: how portcullis's tier and install run; criterion 6 |
| `.github/workflows/ci.yml` | layout: portcullis's `rust` job; CI runs what the tier runs |
| `docs/contributors/index.md` | co-change (14%); it lists what `make install` and `make test` cover |
| `clients/README.md`, `docs/developers/index.md`, `docs/README.md` | criterion 7; the guide's path is S-0059's |
| `design/tech/tech-stack.md` | criterion 6 |
| `design/system/overview.md` | co-change (8%); its `clients` row names TypeScript only |

`flai touches suggest` also listed the TypeScript core's files and `integration/README.md`. This story changes neither, so they are left out. No folder touch is kept: each task names its files.

Figures:

- Forecast: `flai forecast` gave 1h15m: 154 s per unit of size over 7 done large feature stories, times size 29. It is raised to 1h30m. The drift tests build portcullis's middleware, with `signet-client`, `tonic`, and `spiffe`, in a new cargo workspace. That cold build is not in the stories the median comes from. The delivery is flai's: the extra 15 minutes do not move it past what the pull order sets.
- Cost of delay: no value yet. The story has no inputs and no epic, so `flai cod` cannot work one out. The inputs are asked on TH-0108.

### The cargo config's comment

`clients/rust/.cargo/config.toml` was first committed with a comment that overstated what the fallback resolver holds: it cannot keep `simple_asn1` at 0.6.3 across a `cargo update`. Claude Code protects the path (I-0063), so the corrected comment waited on TH-0127; bytepunx allowed it on 2026-12-02 and it is committed.
