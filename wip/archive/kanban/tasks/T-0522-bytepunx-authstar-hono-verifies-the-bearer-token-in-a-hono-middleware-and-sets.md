---
id: T-0522
type: task
nature: feature
title: "@bytepunx/authstar-hono verifies the Bearer token in a Hono middleware and sets the claims in the context"
status: done
parent: S-0130
owner: bytepunx
created: 2026-12-16T05:58:27Z
updated: 2026-12-16T09:16:15Z
transitions:
  - to: ready
    at: 2026-12-16T09:13:40Z
    by: agent-S-0130
  - to: in-progress
    at: 2026-12-16T09:13:40Z
    by: agent-S-0130
  - to: done
    at: 2026-12-16T09:16:15Z
    by: agent-S-0130
stream: S-0130
tags: [clients, typescript, hono]
touches: [clients/typescript/hono/package.json, clients/typescript/hono/tsconfig.json, clients/typescript/hono/tsconfig.test.json, clients/typescript/hono/tsup.config.ts, clients/typescript/hono/src/index.ts, clients/typescript/hono/src/middleware.ts, clients/typescript/hono/src/middleware.test.ts, clients/typescript/package.json, clients/typescript/package-lock.json]
after: [T-0521]
usage:
  source: log
  seconds: 155
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 25
      output: 8631
      cache_read: 1900136
      cache_write: 30903
      cost: 0.7631
---
# T-0522 @bytepunx/authstar-hono verifies the Bearer token in a Hono middleware and sets the claims in the context

## Work

Create `clients/typescript/hono` as T-0521 created the Express package, with `hono` as a peer dependency. The middleware takes the same options, verifies the Bearer token, and sets the claims in Hono's context under a typed variable, so a handler reads them with `c.get`. It answers as the Express middleware does. Keep it free of Node-only APIs, since Hono runs on Bun, Deno, and edge runtimes too; test it on Node for each case the story's fifth criterion lists.

It waits for T-0521, which adds the first package to the workspace's `package.json` and lock that this task changes too.

## Done when

- `scripts/test.sh clients/typescript` passes with the package's tests.
- `npm pack --dry-run` lists `dist` alone, and its `dependencies` name no `@bytepunx/authstar-core`.

## Notes
