---
id: D-0192
title: "A TypeScript framework package's WebSocket upgrade test hands the Node server's upgrade event to the framework's request handler; Nest gateways are not covered"
kind: decision
sources: [S-0130]
topics: [testing, clients, typescript, websocket]
paths: [clients/typescript/express/src/middleware.test.ts, clients/typescript/hono/src/middleware.test.ts, clients/typescript/koa/src/middleware.test.ts, clients/typescript/nestjs/src/guard.test.ts, clients/README.md]
date: 2026-12-17
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0192 A TypeScript framework package's WebSocket upgrade test hands the Node server's upgrade event to the framework's request handler; Nest gateways are not covered

S-0130's criterion 5 asked each of its Express, Hono, Koa, and NestJS packages to test a WebSocket upgrade request. Its narrative records under Decisions: "WebSocket upgrades are tested by handing the server's upgrade event to the framework's request handler, as express-ws/koa-websocket/@hono/node-ws do; Nest gateways are not covered, and the README says so."

So an upgrade request goes through the same middleware or guard as any request and is verified the same way. `clients/README.md` says the NestJS guard covers the upgrade requests that reach it, not Nest gateways. The Hono package is tested on Node through `@hono/node-server` rather than `app.request()`, because `app.request()` runs no upgrade through Node's HTTP server (`design/tech/tech-stack.md`). These upgrade tests, and the expired-token tests, are in the four new packages only: S-0130 left `@bytepunx/authstar-fastify` unchanged.

Source: S-0130 (`wip/archive/agents/S-0130.md` § Decisions).
