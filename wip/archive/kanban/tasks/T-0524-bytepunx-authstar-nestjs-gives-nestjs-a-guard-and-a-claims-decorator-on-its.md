---
id: T-0524
type: task
nature: feature
title: "@bytepunx/authstar-nestjs gives NestJS a guard and a claims decorator on its Express and Fastify platforms"
status: done
parent: S-0130
owner: bytepunx
created: 2026-12-16T05:58:40Z
updated: 2026-12-16T09:24:02Z
transitions:
  - to: ready
    at: 2026-12-16T09:18:59Z
    by: agent-S-0130
  - to: in-progress
    at: 2026-12-16T09:18:59Z
    by: agent-S-0130
  - to: done
    at: 2026-12-16T09:24:02Z
    by: agent-S-0130
stream: S-0130
tags: [clients, typescript, nestjs]
touches: [clients/typescript/nestjs/package.json, clients/typescript/nestjs/tsconfig.json, clients/typescript/nestjs/tsconfig.test.json, clients/typescript/nestjs/tsup.config.ts, clients/typescript/nestjs/src/index.ts, clients/typescript/nestjs/src/guard.ts, clients/typescript/nestjs/src/decorators.ts, clients/typescript/nestjs/src/guard.test.ts, clients/typescript/package.json, clients/typescript/package-lock.json]
after: [T-0523]
usage:
  source: log
  seconds: 303
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 59
      output: 20127
      cache_read: 4431290
      cache_write: 72068
      cost: 1.7796
---
# T-0524 @bytepunx/authstar-nestjs gives NestJS a guard and a claims decorator on its Express and Fastify platforms

## Work

Create `clients/typescript/nestjs` as T-0521 created the Express package, with `@nestjs/common` and `@nestjs/core` as peer dependencies. Give it a module that takes the key provider and the expected tenant, a guard that verifies the Bearer token and sets the claims on the request, and a parameter decorator that hands the claims to a handler. The guard answers 401 with `WWW-Authenticate: Bearer` or 503 as the Express middleware does, and lets a degraded token through. Test it on Nest's Express and Fastify platforms for each case the story's fifth criterion lists. Nest compiles with decorators on: set that in this package's `tsconfig` alone.

It waits for T-0523, which changes the workspace's `package.json` and lock before it.

## Done when

- `scripts/test.sh clients/typescript` passes with the package's tests on both platforms.
- `npm pack --dry-run` lists `dist` alone, and its `dependencies` name no `@bytepunx/authstar-core`.

## Notes
