---
id: D-0197
title: "The TypeScript framework packages and web stay on @bytepunx/authstar-core ^2.0.0 until core 3.0.0 is on npm; moving them to ^3.0.0 is a follow-up that must also move web's e2e JWKS fixture off http://"
kind: decision
sources: [S-0138, TH-0266]
topics: [typescript, jwt, release, web, node]
paths: [clients/typescript/fastify/package.json, clients/typescript/express/package.json, clients/typescript/hono/package.json, clients/typescript/koa/package.json, clients/typescript/nestjs/package.json, web/package.json, web/playwright.config.ts, clients/typescript/core/src/key-providers.ts]
date: 2026-12-18
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0197 The TypeScript framework packages and web stay on @bytepunx/authstar-core ^2.0.0 until core 3.0.0 is on npm; moving them to ^3.0.0 is a follow-up that must also move web's e2e JWKS fixture off http://

S-0138 made `jwksKeyProvider` in `@bytepunx/authstar-core` refuse a JWKS URL that is not `https://`, with no option to allow `http://`, in a commit marked breaking so release-please cuts core 3.0.0. `clients/README.md` § HTTPS records the refusal itself.

The planner's plan on TH-0266, which the orchestrator approved, left two things out of that story on purpose: "The Fastify plugin stays on `^2.0.0` in this story. Raising it to `^3.0.0` before core 3.0.0 is on npm would break the workspace link. It needs a follow-up after the release, and so does web's e2e fixture, which points `INTERNAL_JWT_JWKS_URL` at an `http://` fake backend (`web/playwright.config.ts`)." The orchestrator's approval: "Leaving out `clients/typescript/fastify/package.json` and `web/` is right until 3.0.0 is on npm", and the follow-up story is left to the operator.

On main after S-0138, the express, fastify, hono, koa, and nestjs packages and `web/package.json` all ask for `@bytepunx/authstar-core` `^2.0.0`, and `web/playwright.config.ts` sets `INTERNAL_JWT_JWKS_URL` to the fake backend's `/__jwks`. So a story that moves any of them to core 3.0.0 waits until `npm view` answers 3.0.0, and for web it must also stop the e2e fixture fetching keys over `http://`, which core 3.0.0 refuses; `clients/README.md` § HTTPS says a test passes its keys to `staticKeyProvider` instead.

Source: TH-0266, S-0138 (`wip/archive/agents/S-0138.md` § Decisions).
