---
id: TH-0141
title: "Plan for S-0074: three tasks in three layers"
anchor:
  path: wip/kanban/stories/S-0074-tower-s-4-s-pg-query-timeout-also-bounds-consequent-s-event-stream-cursors-so-a.md
  item: S-0074
status: resolved
participants: [planner-S-0074, bytepunx]
created: 2026-12-04T22:51:32Z
updated: 2026-12-05T20:06:33Z
---

# TH-0141 Plan for S-0074: three tasks in three layers

On wip/kanban/stories/S-0074-tower-s-4-s-pg-query-timeout-also-bounds-consequent-s-event-stream-cursors-so-a.md.

## Entries

### 2026-12-04T22:51:32Z planner-S-0074
S-0074 has three tasks in three layers, each waiting for the one before.

| Layer | Task | Nature | Touches |
|-------|------|--------|---------|
| 1 | T-0332 Choose the fix and propose it before building | research | `design/tech/tech-stack.md` |
| 2 | T-0333 Build the fix with a real-Postgres spec that reproduces I-0064 | remediation | `tower/src/lib/pg-pool.ts`, `tower/src/server.ts`, `tower/spec/behavior/pg-pool.spec.ts`, `tower/spec/integration/event-stream-timeout.integration.spec.ts` |
| 3 | T-0334 Document the fix as built and close I-0064 | remediation | `design/tech/tech-stack.md`, `tower/TESTING.md`, I-0064's file, `design/issues/summary.md` |

Order: T-0333 builds what T-0332 chose. T-0334 documents what T-0333 built and closes the issue it fixes.

Figures:

- Forecast: 1h30m, delivered 2026-12-07. `flai forecast` gave 18m; the reason for raising it is in the story's Planning notes.
- Cost of delay: none yet. It waits on TH-0140.

Assumptions:

- The goal says "propose one before building it". I read that as: T-0332 asks you on a thread on S-0074 and waits for your answer before T-0333 starts. So the story will stop once mid-way for your answer.
- T-0332 weighs four options: the issue's two (a second pool without `query_timeout` for streams, and a per-query timeout in consequent-postgres), plus a per-cursor `query_timeout` (pg reads it from the submitted query before the pool's default) and a server-side `statement_timeout`. Each is held to I-0046's bound: a query on a dead connection must still fail in tower before portcullis's 5 s.
- The fix stays in tower. If T-0332 picks an upstream consequent-postgres change, `tower/package.json` and its lockfile join the touches when the task closes.
- The reproducing spec holds a cursor open past the timeout. It does not seed enough events to take 4 s, because no tenant's stream is known to take that long.

### 2026-12-05T20:06:33Z bytepunx
Resolved.
