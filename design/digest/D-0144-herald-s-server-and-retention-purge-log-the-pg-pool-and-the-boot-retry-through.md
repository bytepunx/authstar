---
id: D-0144
title: Herald's server and retention purge log the pg pool and the boot retry through pino child loggers (component pg-pool, boot), as tower does, because fastify's app.log does not exist yet at boot
kind: decision
sources: [S-0081, T-0378]
topics: [herald, node, boot, postgres, code]
paths: [herald/src/server.ts, herald/src/purge-retention.ts, herald/src/lib/pg-pool.ts, herald/src/lib/boot-consequent.ts]
date: 2026-12-06
status: active
absorbed_by: ""
asked_again: []
cited: [S-0106, T-0427, TH-0178]
---

# D-0144 Herald's server and retention purge log the pg pool and the boot retry through pino child loggers (component pg-pool, boot), as tower does, because fastify's app.log does not exist yet at boot

S-0081 gave herald a pg pool with error listeners (`createPgPool`) and a boot that rebuilds consequent and seeds again (`bootConsequent`), both of which log before herald's fastify app is built. Its narrative records under Decisions: "Server and purge log the pool and boot through pino child loggers (component pg-pool, boot), as tower does, since fastify's app.log does not exist yet at boot."

It also records how the retry logs: "bootConsequent warns only on attempts before the last; the last error is thrown for main().catch to log once (logging.md: errors log once)."

So a Node service that must log before its fastify app exists, such as keep gaining the same pool or boot retry, makes a pino child logger with a `component` field rather than waiting for `app.log`, and lets the final error reach `main().catch` alone.

Source: S-0081 (`wip/archive/agents/S-0081.md` § Decisions), T-0378.
