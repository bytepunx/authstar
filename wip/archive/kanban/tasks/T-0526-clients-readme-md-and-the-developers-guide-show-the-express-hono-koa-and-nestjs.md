---
id: T-0526
type: task
nature: feature
title: clients/README.md and the developers guide show the Express, Hono, Koa, and NestJS setups, and tech-stack.md records their dependencies
status: done
parent: S-0130
owner: bytepunx
created: 2026-12-16T05:58:52Z
updated: 2026-12-16T09:27:09Z
transitions:
  - to: ready
    at: 2026-12-16T09:24:26Z
    by: agent-S-0130
  - to: in-progress
    at: 2026-12-16T09:24:26Z
    by: agent-S-0130
  - to: done
    at: 2026-12-16T09:27:09Z
    by: agent-S-0130
stream: S-0130
tags: [clients, typescript, documentation]
touches: [clients/README.md, docs/developers/index.md, design/tech/tech-stack.md, design/system/overview.md, clients/typescript/express/src/middleware.ts, clients/typescript/hono/src/middleware.ts, clients/typescript/koa/src/middleware.ts, clients/typescript/nestjs/src/guard.ts]
after: [T-0524]
usage:
  source: log
  seconds: 163
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 41
      output: 14079
      cache_read: 3099724
      cache_write: 50412
      cost: 1.2448
---
# T-0526 clients/README.md and the developers guide show the Express, Hono, Koa, and NestJS setups, and tech-stack.md records their dependencies

## Work

In `clients/README.md`, add the four packages to the layout and give each a short setup example. In `docs/developers/index.md`, add a section for Node upstreams that points to those examples, as the Rust section does. In `design/tech/tech-stack.md`, record each framework peer dependency and test dependency the packages add, with its version range. Name the packages in the `clients` row of `design/system/overview.md`.

It waits for T-0524, the last package, so the examples match what the packages export. It shares no path with T-0525, so the two run together.

## Done when

- Each example compiles against its package as it is exported.
- `flai check --strict` and the markdown tier pass.

## Notes
