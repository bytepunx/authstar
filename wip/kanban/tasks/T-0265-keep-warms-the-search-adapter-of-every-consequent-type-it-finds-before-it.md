---
id: T-0265
type: task
nature: remediation
title: Keep warms the search adapter of every consequent type it finds before it listens, so its first webhook after a restart runs no DDL
status: ready
parent: S-0061
owner: bytepunx
created: 2026-11-28T22:04:52Z
updated: 2026-11-28T22:09:18Z
transitions:
  - to: ready
    at: 2026-11-28T22:09:18Z
    by: agent-S-0061
stream: S-0061
tags: [keep]
touches: [keep/src/lib/warm-search-adapters.ts, keep/spec/behavior/warm-search-adapters.spec.ts, keep/src/server.ts, keep/spec/integration/webhook-after-restart.integration.spec.ts, keep/TESTING.md]
after: [T-0263]
---
# T-0265 Keep warms the search adapter of every consequent type it finds before it listens, so its first webhook after a restart runs no DDL

## Work

Fix the stall T-0263 names. It waits for T-0263, which confirms the cause and writes the spec this task turns from `it.fails` into `it`; when T-0263 found another cause, follow its `## Decisions` and the `## Work` it rewrote here instead.

For the proposed cause: consequent creates a type's search adapter, and runs its DDL, on the first `find()` of that type in a process (S-0053, `tower/src/server.ts`). Write `keep/src/lib/warm-search-adapters.ts`, which runs one `find()` that matches nothing for each type keep finds by search criteria (`grep -n "consequent.find(" keep/src` lists them: at least `customer`, `planMapping`, `subscription`, `trial`, and `stripeEvent`), and logs the time it took. Call it in `keep/src/server.ts` after `initializeConsequent` and before `app.listen`. Test in `keep/spec/behavior/warm-search-adapters.spec.ts` that it finds each type once, with a fake consequent.

Turn the T-0263 spec into `it`, so it passes only with the warm-up, and update its entry in `keep/TESTING.md`.

## Done when

- `keep/spec/integration/webhook-after-restart.integration.spec.ts` passes as `it`: the first checkout after a fresh start on an existing database answers 200 within 5 s.
- `keep/spec/behavior/warm-search-adapters.spec.ts` passes and covers every type `keep/src` finds.
- `keep/src/server.ts` warms the adapters before it listens.

## Notes
