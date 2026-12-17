---
id: T-0523
type: task
nature: feature
title: "@bytepunx/authstar-koa verifies the Bearer token in a Koa middleware and sets the claims on ctx.state"
status: done
parent: S-0130
owner: bytepunx
created: 2026-12-16T05:58:35Z
updated: 2026-12-16T09:18:43Z
transitions:
  - to: ready
    at: 2026-12-16T09:16:29Z
    by: agent-S-0130
  - to: in-progress
    at: 2026-12-16T09:16:29Z
    by: agent-S-0130
  - to: done
    at: 2026-12-16T09:18:43Z
    by: agent-S-0130
stream: S-0130
tags: [clients, typescript, koa]
touches: [clients/typescript/koa/package.json, clients/typescript/koa/tsconfig.json, clients/typescript/koa/tsconfig.test.json, clients/typescript/koa/tsup.config.ts, clients/typescript/koa/src/index.ts, clients/typescript/koa/src/middleware.ts, clients/typescript/koa/src/middleware.test.ts, clients/typescript/package.json, clients/typescript/package-lock.json]
after: [T-0522]
usage:
  source: log
  seconds: 134
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 30
      output: 10141
      cache_read: 2232687
      cache_write: 36311
      cost: 0.8966
---
# T-0523 @bytepunx/authstar-koa verifies the Bearer token in a Koa middleware and sets the claims on ctx.state

## Work

Create `clients/typescript/koa` as T-0521 created the Express package, with `koa` as a peer dependency. The middleware takes the same options, verifies the Bearer token, sets the claims on `ctx.state` with a typed accessor, and answers as the Express middleware does. Test it for each case the story's fifth criterion lists.

It waits for T-0522, which changes the workspace's `package.json` and lock before it.

## Done when

- `scripts/test.sh clients/typescript` passes with the package's tests.
- `npm pack --dry-run` lists `dist` alone, and its `dependencies` name no `@bytepunx/authstar-core`.

## Notes
