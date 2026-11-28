---
id: S-0054
type: story
nature: feature
title: A Rust client crate verifies portcullis's internal JWT, so a Rust upstream need not hand-roll it
status: backlog
owner: alex
created: 2026-11-28T04:41:26Z
updated: 2026-11-28T04:41:26Z
transitions: []
tags: [clients]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
draft: true
---
# S-0054 A Rust client crate verifies portcullis's internal JWT, so a Rust upstream need not hand-roll it

## Goal

A Rust application behind portcullis verifies the internal JWT with a crate from this repository, as a Node application does with `clients/typescript/core` and `clients/typescript/fastify`. Today `clients/` holds TypeScript only, so a Rust upstream writes its own verification. Spotter, the sibling project at `../spotter` with an axum upstream, is the first: it verifies the token with its own code, and epic [E-0006](../epics/E-0006-websocket-upgrades-pass-through-portcullis-so-applications-can-serve-live.md) names a Rust client library as a gap outside its scope.

The crate lives under `clients/rust/`, beside `clients/typescript/`, as `clients/README.md` lays out one top-level directory per language. It verifies what `portcullis/crates/authstar-middleware/src/jwt/internal.rs` mints and treats the cases `clients/README.md` describes as the TypeScript core does.

## Acceptance criteria

- [ ] A crate under `clients/rust/` verifies an internal JWT: ES256 only, the key chosen by `kid` from the tenant's JWKS at `https://<tenant-host>/.well-known/jwks.json`, `exp` enforced, and the `tenant` on the protected header checked against the tenant the caller expects (ADR-0089)
- [ ] The JWKS is fetched over HTTPS, cached, and fetched again on an unknown `kid`, so a key rotation needs no restart; a caller can also supply keys itself, for tests
- [ ] The verified claims are a typed struct with every claim `clients/README.md` lists; `enrichmentStatus: "degraded"` is returned as a value the caller must handle, never as a verification error, and `roles` and `permissions` stay apart
- [ ] An axum or tower layer, behind a cargo feature, takes the `Authorization: Bearer` token from a request, verifies it, and hands the claims to the handler, answering 401 when the token is missing or does not verify; it works on a WebSocket upgrade request as on any other
- [ ] Tests verify tokens minted by portcullis's own signing code, or fixtures made from it, so the crate and portcullis cannot drift unnoticed: a valid token, an expired one, a wrong tenant, an unknown `kid`, a non-ES256 `alg`, and a degraded token
- [ ] `clients/rust` is a sub-project in `system-flow.yaml` with a test tier that `flai test` runs, and `design/tech/tech-stack.md` records each dependency the crate adds
- [ ] `clients/README.md` and the application-developer documentation show a Rust upstream verifying the token with the crate

## Tasks

## Notes

Requested by the operator on 2026-11-28, with E-0006 (WebSocket upgrades) to be worked first. The two meet in spotter: its dashboard holds one long-lived WebSocket to a Rust upstream, which receives the internal JWT on the upgrade request once E-0006 lands. This story does not wait on E-0006: the token is the same on a plain request.

For the planner and the operator to settle: the crate's name and whether it is published to crates.io, which the release tooling under `clients/` (`release-please-config.json`) would then need; whether the layer targets axum, tower, or both; and the minimum supported Rust version. Not in scope: an `aud` claim on the internal JWT and the `/_authstar/me/account` endpoint, which E-0006 also lists as gaps apart.

No cost of delay inputs are set: they are the operator's.
