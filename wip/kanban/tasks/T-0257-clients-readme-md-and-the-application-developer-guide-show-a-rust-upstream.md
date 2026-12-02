---
id: T-0257
type: task
nature: feature
title: clients/README.md and the application-developer guide show a Rust upstream verifying the token, and tech-stack.md records the crate's dependencies
status: done
parent: S-0054
owner: bytepunx
created: 2026-11-28T04:56:21Z
updated: 2026-11-29T14:00:44Z
transitions:
  - to: ready
    at: 2026-11-29T13:58:20Z
    by: agent-S-0054
  - to: in-progress
    at: 2026-11-29T13:58:20Z
    by: agent-S-0054
  - to: done
    at: 2026-11-29T14:00:44Z
    by: agent-S-0054
stream: S-0054
tags: [clients, rust, docs]
touches: [clients/README.md, docs/developers/index.md, design/tech/tech-stack.md, design/system/overview.md]
after: [T-0255]
usage:
  source: log
  seconds: 144
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 39
      output: 15147
      cache_read: 3506453
      cache_write: 54229
      cost: 1.3674
---
# T-0257 clients/README.md and the application-developer guide show a Rust upstream verifying the token, and tech-stack.md records the crate's dependencies

## Work

- `clients/README.md`:
  - Add `rust/` to the Layout block, with the crate's name.
  - Replace "no other language's directories exist yet" with what is true.
  - Under "Core, and how framework packages consume it", say how the Rust crate does it: one crate, the framework as a cargo feature. Say whether it is published, as TH-0108 settles.
  - Add a short example: an axum router with the layer, and a handler that reads the claims and handles `Degraded`.
  - Say which key source fits a Rust upstream reached at a tenant's host: the one JWKS URL, as `jwksKeyProvider` is for TypeScript. Say that the crate has no per-tenant resolver yet.
- The application-developer guide, `docs/developers/index.md`:
  - S-0059 creates it. When S-0059 is on main, add a Rust section that links the crate's part of `clients/README.md`.
  - When it is not, create the file with front matter and that one section, and add the developers row to `docs/README.md`. S-0059 then writes its WebSocket section around it. Record which case held in this task's Notes.
  - The guide shows the dependency line spotter would write, by git or path, or by version if TH-0108 publishes the crate.
- `design/tech/tech-stack.md`: add a section for the Rust client crate. Name each dependency, its version as `Cargo.lock` resolved it, and why. Name the alternatives considered, as the chronicle section does: `jsonwebtoken` over `jose`-like crates, `reqwest` with `rustls`, and axum 0.8 against portcullis's 0.7.
- `design/system/overview.md`: the `clients` row of its Parts table names the Rust crate beside the TypeScript packages, and Rust in its technology column.

This task waits for T-0255, whose layer and extractor the examples show. The last of the crate's dependencies is in `Cargo.lock` by then.

## Done when

- `clients/README.md`, `docs/developers/index.md`, `design/tech/tech-stack.md`, and `design/system/overview.md` say each thing above, and every link resolves
- `flai check --strict` and the markdown lint pass

## Notes

S-0059 was on main when this task ran, so `docs/developers/index.md` existed: the task added its `## Rust upstreams` section, and `docs/README.md` already had the developers row and is unchanged.
