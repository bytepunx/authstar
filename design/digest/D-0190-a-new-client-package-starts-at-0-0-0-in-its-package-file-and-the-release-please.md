---
id: D-0190
title: A new client package starts at 0.0.0 in its package file and the release-please manifest, so its first feat release is 0.1.0
kind: decision
sources: [S-0130]
topics: [release, clients, typescript]
paths: [clients/.release-please-manifest.json, clients/release-please-config.json]
date: 2026-12-17
status: active
absorbed_by: ""
asked_again: []
cited: [S-0131, S-0132]
---

# D-0190 A new client package starts at 0.0.0 in its package file and the release-please manifest, so its first feat release is 0.1.0

S-0130 added four npm packages, `@bytepunx/authstar-express`, `-hono`, `-koa`, and `-nestjs`, as release-please components beside `core` and `fastify`. Its narrative records under Decisions: "New packages start at 0.0.0 in package.json and the release-please manifest; their first feat release is 0.1.0."

`clients/.release-please-manifest.json` holds `typescript/express`, `typescript/hono`, `typescript/koa`, and `typescript/nestjs` at `0.0.0`, and `docs/operators/index.md` names `express-v0.1.0` as the first release tag an owner publishes by hand (D-0006). So a story that adds a client package, in any language release-please versions, starts it at 0.0.0 rather than choosing a first version itself.

Source: S-0130 (`wip/archive/agents/S-0130.md` § Decisions).
