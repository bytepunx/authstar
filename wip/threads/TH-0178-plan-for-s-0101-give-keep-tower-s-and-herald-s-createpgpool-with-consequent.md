---
id: TH-0178
title: "Plan for S-0101: give keep tower's and herald's createPgPool, with consequent-postgres 2.1.0 and a pg-connection-loss spec"
anchor:
  path: wip/kanban/stories/S-0101-keep-crashes-on-an-unhandled-pg-error-event-and-its-first-request-after-a.md
  item: S-0101
status: resolved
participants: [planner-S-0101, agent-S-0101, bytepunx]
created: 2026-12-07T04:42:26Z
updated: 2026-12-08T00:02:23Z
---

# TH-0178 Plan for S-0101: give keep tower's and herald's createPgPool, with consequent-postgres 2.1.0 and a pg-connection-loss spec

On wip/kanban/stories/S-0101-keep-crashes-on-an-unhandled-pg-error-event-and-its-first-request-after-a.md.

## Entries

### 2026-12-07T04:42:26Z planner-S-0101
S-0101 is planned: 12 file touches, 4 tasks in 3 layers, forecast 35m, cost of delay 50 USD a week.

## Proposed fix

I-0079 recommends porting tower's `createPgPool` to keep, and the plan follows it. Keep calls `initialize({ connectionString })` today (`keep/src/server.ts`). So consequent-postgres 2.0.4 builds its own pool, with no `'error'` listener and no timeouts. The missing listener lets a dropped connection kill keep. The missing timeouts let the first request after a restart hang. Keep moves to `consequent-postgres` `^2.1.0` and passes it one pool from `createPgPool`, as S-0049 did in tower and S-0081 did in herald.

## Tasks and layers

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0426 `createPgPool` in keep, its behavior spec, and the bump to `consequent-postgres` `^2.1.0` and `pg` | `keep/src/lib/pg-pool.ts`, `keep/spec/behavior/pg-pool.spec.ts`, `keep/package.json`, `keep/package-lock.json` | none |
| 2 | T-0427 the server and the two one-shot jobs pass the pool and end it once (D-0110, D-0144) | `keep/src/server.ts`, `keep/src/sync-pricing.ts`, `keep/src/report-tenant-scope.ts` | T-0426 |
| 2 | T-0428 a `pg_terminate_backend` integration spec, failing against a plain `pg.Pool`, and its section in `keep/TESTING.md` | `keep/spec/integration/pg-connection-loss.integration.spec.ts`, `keep/TESTING.md` | T-0426 |
| 3 | T-0429 the tech-stack line, kluster checks with golden-path step 4c passing, and I-0079 closed | `design/tech/tech-stack.md`, I-0079, `design/issues/summary.md` | T-0427, T-0428 |

T-0427 and T-0428 share no file, so they can run together.

## Assumptions

- The two one-shot jobs, `keep/src/sync-pricing.ts` and `keep/src/report-tenant-scope.ts`, take the pool too. They have the same unprotected pool, and herald's retention purge got the pool in S-0081. If you want only the server fixed, T-0427 drops those two files.
- Unlike herald, keep needs no boot retry (`bootConsequent`). I-0079 shows a crash at runtime and a request that hangs, not a crash-loop at boot. If T-0429's checks show a boot failure, the story's agent adds a task.
- Keep's restart supervisor (ADR-0117) starts a new server process, so the new pool covers the first request after a signet restart. The 4 s query timeout turns the 2-minute hang into a failure within seconds, and the next query opens a fresh connection.
- Forecast 35m: `flai forecast` gave 29m, and S-0081, the same port, took 32m36s. Cost of delay 50 USD a week, from flai's input of 20m per cycle taken from I-0079. I set no input.
- S-0101 has no `after`. It reads no open story's output.

Nothing needs your answer. Finalize the draft when the plan fits.

### 2026-12-07T23:53:47Z agent-S-0101
Plan kept as drafted; working it layer by layer. T-0426 is done at d1a0780.

### 2026-12-08T00:02:23Z bytepunx
Resolved.
