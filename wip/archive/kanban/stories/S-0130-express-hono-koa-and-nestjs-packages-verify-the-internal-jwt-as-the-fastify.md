---
id: S-0130
type: story
nature: feature
title: Express, Hono, Koa, and NestJS packages verify the internal JWT as the Fastify plugin does, and publish to npm
status: done
parent: E-0008
owner: bytepunx
created: 2026-12-16T05:58:12Z
updated: 2026-12-17T03:26:56Z
transitions:
  - to: ready
    at: 2026-12-16T08:14:54Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-16T09:09:05Z
    by: agent-S-0130
  - to: review
    at: 2026-12-16T09:29:13Z
    by: agent-S-0130
  - to: done
    at: 2026-12-17T03:26:56Z
    by: bytepunx
tags: [clients, typescript]
topics: [jwt, documentation, release]
touches: [clients/typescript/express, clients/typescript/hono, clients/typescript/koa, clients/typescript/nestjs, clients/typescript/express/package.json, clients/typescript/express/tsconfig.json, clients/typescript/express/tsconfig.test.json, clients/typescript/express/tsup.config.ts, clients/typescript/express/src/index.ts, clients/typescript/express/src/middleware.ts, clients/typescript/express/src/middleware.test.ts, clients/typescript/hono/package.json, clients/typescript/hono/tsconfig.json, clients/typescript/hono/tsconfig.test.json, clients/typescript/hono/tsup.config.ts, clients/typescript/hono/src/index.ts, clients/typescript/hono/src/middleware.ts, clients/typescript/hono/src/middleware.test.ts, clients/typescript/koa/package.json, clients/typescript/koa/tsconfig.json, clients/typescript/koa/tsconfig.test.json, clients/typescript/koa/tsup.config.ts, clients/typescript/koa/src/index.ts, clients/typescript/koa/src/middleware.ts, clients/typescript/koa/src/middleware.test.ts, clients/typescript/nestjs/package.json, clients/typescript/nestjs/tsconfig.json, clients/typescript/nestjs/tsconfig.test.json, clients/typescript/nestjs/tsup.config.ts, clients/typescript/nestjs/src/index.ts, clients/typescript/nestjs/src/guard.ts, clients/typescript/nestjs/src/decorators.ts, clients/typescript/nestjs/src/guard.test.ts, clients/typescript/package.json, clients/typescript/package-lock.json, clients/release-please-config.json, clients/.release-please-manifest.json, ".github/workflows/publish-express.yml", ".github/workflows/publish-hono.yml", ".github/workflows/publish-koa.yml", ".github/workflows/publish-nestjs.yml", docs/operators/index.md, system-flow.yaml, clients/README.md, docs/developers/index.md, design/tech/tech-stack.md, design/system/overview.md, design/issues/I-0111-a-typescript-framework-package-answers-401-malformed-not-503-when-a-custom-key.md, design/issues/summary.md, design/issues/I-0102-flai-check-finds-roles-baseline-outside-the-story-at-close-out.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1220
  priced_by: harness
  turns:
    - day: 2026-12-16
      ceremony: 4
      work: 45
  subagents:
    - type: fork
      runs: 6
      calls: 73
      cost: 5.2031
      last: 2026-12-16T09:24:57Z
  models:
    - model: claude-opus-5-5
      input: 284
      output: 96373
      cache_read: 21217659
      cache_write: 345074
      cost: 8.5209
  strategic:
    - kind: orchestrator
      seconds: 42
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 18
          output: 144
          cache_read: 574375
          cache_write: 111281
          cost: 0.7356
cost_of_delay:
  value: 51.79
  by: planner-E-0008
  at: 2026-12-16T06:09:29Z
forecast:
  duration: 1h44m
  delivery: 2026-12-16T16:39:00Z
  basis: "Its own forecast of 1h44m; 9th in the pull order with an in-progress limit of 2, behind S-0107, S-0109, S-0111, S-0112, S-0118, S-0119, S-0121, S-0122, S-0124 and S-0125."
  by: flai
  at: 2026-12-16T08:40:59Z
finalized:
  by: orchestrator
  at: 2026-12-16T06:12:03Z
---
# S-0130 Express, Hono, Koa, and NestJS packages verify the internal JWT as the Fastify plugin does, and publish to npm

## Goal

A Node application behind portcullis verifies the internal JWT with one package from this repository, on whichever of the most used Node frameworks it runs. Today only Fastify has one, `@bytepunx/authstar-fastify`; an Express, Hono, Koa, or NestJS application wires `@bytepunx/authstar-core` by hand.

Each new package follows `clients/README.md` § "Core, and how framework packages consume it": an npm workspace beside `core` and `fastify`, bundling core's compiled output into its own `dist`, with no runtime dependency on the published core.

## Acceptance criteria

- [x] `@bytepunx/authstar-express` gives Express 4 and 5 a middleware that takes the `Authorization: Bearer` token, verifies it, puts the claims on the request, and answers 401 with `WWW-Authenticate: Bearer` or 503 as the Fastify plugin does; a degraded token reaches the handler
- [x] `@bytepunx/authstar-hono` gives Hono a middleware that sets the claims in the context and answers as above, tested on Node
- [x] `@bytepunx/authstar-koa` gives Koa a middleware that sets the claims on `ctx.state` and answers as above
- [x] `@bytepunx/authstar-nestjs` gives NestJS a guard and a parameter decorator for the claims, on Nest's Express and Fastify platforms, and answers as above
- [x] Each package bundles core's compiled output as the Fastify package does, and its tests cover a valid, a degraded, an expired, a wrong-tenant, and a missing token, and a WebSocket upgrade request
- [x] Each package is a release-please component with a publish workflow that uses npm Trusted Publishing as `publish-fastify.yml` does, and a sub-project in `system-flow.yaml`. Registering each package's trusted publisher on npmjs.com is listed in `docs/operators/index.md` as the operator's step (D-0006)
- [x] `clients/README.md` and `docs/developers/index.md` show each framework's setup, and `design/tech/tech-stack.md` records each dependency added

## Tasks
- T-0521 @bytepunx/authstar-express verifies the Bearer token in an Express 4 and 5 middleware and puts the claims on the request
- T-0522 @bytepunx/authstar-hono verifies the Bearer token in a Hono middleware and sets the claims in the context
- T-0523 @bytepunx/authstar-koa verifies the Bearer token in a Koa middleware and sets the claims on ctx.state
- T-0524 @bytepunx/authstar-nestjs gives NestJS a guard and a claims decorator on its Express and Fastify platforms
- T-0525 The four new npm packages are release-please components and sub-projects with Trusted Publishing workflows, and the operator's npm step is documented
- T-0526 clients/README.md and the developers guide show the Express, Hono, Koa, and NestJS setups, and tech-stack.md records their dependencies

## Notes

Drafted by the planner for E-0008.

### Planning

Tasks and layers:

| Layer | Tasks | Why |
|-------|-------|-----|
| 1 | T-0521 | Express, the first package; it adds itself to the workspace |
| 2 | T-0522 | Hono; after T-0521 for the workspace's `package.json` and lock |
| 3 | T-0523 | Koa; after T-0522 for the same files |
| 4 | T-0524 | NestJS; after T-0523 for the same files |
| 5 | T-0525, T-0526 | Release and docs name all four packages; no path in common |

Touches, and where each came from (none was declared before this plan):

| Touch | Source |
|-------|--------|
| `clients/typescript/express`, `hono`, `koa`, `nestjs` (folders) | layout: four new package directories, each laid out as `clients/typescript/fastify`. Kept as folder touches because release-please and the build may add files there no task can name yet, such as a `CHANGELOG.md`; no other open story touches below them |
| each package's `package.json`, `tsconfig.json`, `tsconfig.test.json`, `tsup.config.ts`, `src/` files | layout: the Fastify package's files; criteria 1 to 5 |
| `clients/typescript/package.json`, `package-lock.json` | layout: the workspace lists its packages and locks their dependencies |
| `clients/release-please-config.json`, `clients/.release-please-manifest.json`, `.github/workflows/publish-*.yml`, `docs/operators/index.md`, `system-flow.yaml` | criterion 6 |
| `clients/README.md`, `docs/developers/index.md`, `design/tech/tech-stack.md` | criterion 7 |
| `design/system/overview.md` | co-change: its `clients` row names the packages |

`flai touches suggest` also listed `scripts/README.md` (18%), `scripts/test.sh` (17%), the Fastify and core `package.json` and CHANGELOG files, and `integration/README.md`. `scripts/test.sh` already runs every workspace of `clients/typescript` through its `npm test`, and CI's matrix runs that project whole, so neither changes; the others belong to packages this story leaves alone.

No `after`: the packages build on the core as it is on main. S-0127 changes the core's reasons, which these packages pick up when they are rebuilt; they read nothing S-0127 writes.

Figures:

- Forecast: `flai forecast` gave 1h44m, the median 114 s per unit of size over 12 done large feature stories, times size 54. Kept: the size is swollen by four packages' config files, which are near copies of the Fastify package's, and NestJS's two platforms make up for it. The delivery is flai's.
- Cost of delay: 51.79 USD a week, `flai cod`'s share of E-0008's 500 USD a week penalty by this story's forecast. Kept, for the reason S-0127 gives.
