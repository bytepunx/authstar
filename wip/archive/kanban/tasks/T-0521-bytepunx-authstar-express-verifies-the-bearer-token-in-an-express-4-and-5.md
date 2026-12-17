---
id: T-0521
type: task
nature: feature
title: "@bytepunx/authstar-express verifies the Bearer token in an Express 4 and 5 middleware and puts the claims on the request"
status: done
parent: S-0130
owner: bytepunx
created: 2026-12-16T05:58:20Z
updated: 2026-12-16T09:13:28Z
transitions:
  - to: ready
    at: 2026-12-16T09:09:49Z
    by: agent-S-0130
  - to: in-progress
    at: 2026-12-16T09:09:49Z
    by: agent-S-0130
  - to: done
    at: 2026-12-16T09:13:28Z
    by: agent-S-0130
stream: S-0130
tags: [clients, typescript, express]
touches: [clients/typescript/express/package.json, clients/typescript/express/tsconfig.json, clients/typescript/express/tsconfig.test.json, clients/typescript/express/tsup.config.ts, clients/typescript/express/src/index.ts, clients/typescript/express/src/middleware.ts, clients/typescript/express/src/middleware.test.ts, clients/typescript/package.json, clients/typescript/package-lock.json]
usage:
  source: log
  seconds: 219
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 46
      output: 15530
      cache_read: 3419174
      cache_write: 55608
      cost: 1.3731
---
# T-0521 @bytepunx/authstar-express verifies the Bearer token in an Express 4 and 5 middleware and puts the claims on the request

## Work

Create `clients/typescript/express` as a workspace laid out as `clients/typescript/fastify`: its `package.json` with `express` 4 and 5 as a peer dependency, its `tsconfig` files, and a `tsup` config that bundles core's compiled output. Add it to the workspaces and the `build` script of `clients/typescript/package.json`.

The middleware takes the options the Fastify plugin takes (a key provider and the expected tenant), reads the `Authorization: Bearer` token with core's `extractBearerToken`, verifies it, and sets the claims on the request with a typed accessor. It answers 401 with `WWW-Authenticate: Bearer` for a missing or refused token and 503 for `key-resolution-failed`, and passes a degraded token on. Test it against Express 4 and 5 for each case the story's fifth criterion lists.

This task waits for none. Hono, Koa, and NestJS follow it one at a time, since each adds itself to the workspace's `package.json` and lock.

## Done when

- `scripts/test.sh clients/typescript` passes with the package's tests on both Express majors.
- `npm pack --dry-run` in the package lists `dist` alone, and its `dependencies` name no `@bytepunx/authstar-core`.

## Notes
