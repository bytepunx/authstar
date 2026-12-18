---
id: T-0530
type: task
nature: feature
title: clients/README.md and the developers guide show the Rust per-tenant source, the actix setup, and a crates.io dependency
status: done
parent: S-0131
owner: bytepunx
created: 2026-12-16T05:59:36Z
updated: 2026-12-17T21:03:09Z
transitions:
  - to: ready
    at: 2026-12-17T20:59:07Z
    by: agent-S-0131
  - to: in-progress
    at: 2026-12-17T20:59:08Z
    by: agent-S-0131
  - to: done
    at: 2026-12-17T21:03:09Z
    by: agent-S-0131
stream: S-0131
tags: [clients, rust, documentation]
touches: [clients/README.md, docs/developers/index.md, design/tech/tech-stack.md]
after: [T-0528]
usage:
  source: log
  seconds: 241
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 31
      output: 10267
      cache_read: 2819892
      cache_write: 63254
      cost: 1.2255
---
# T-0530 clients/README.md and the developers guide show the Rust per-tenant source, the actix setup, and a crates.io dependency

## Work

In `clients/README.md` § Rust, describe the per-tenant source and the `actix` feature with an example, and drop the sentences saying the crate has no per-tenant resolver and is not published. In `docs/developers/index.md` § "Rust upstreams", show the crates.io dependency first, keeping git and path as alternatives. Record `actix-web` and any test dependency the story adds in `design/tech/tech-stack.md` § "authstar-client (Rust client crate)".

It waits for T-0528, so the examples match the code. It shares no path with T-0529, so the two run together.

## Done when

- The README's actix example is the doctest of `src/actix.rs`, or matches it.
- `flai check --strict` and the markdown tier pass.

## Notes
