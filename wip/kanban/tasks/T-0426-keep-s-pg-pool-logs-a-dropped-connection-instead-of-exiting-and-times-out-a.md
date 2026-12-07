---
id: T-0426
type: task
nature: remediation
title: Keep's pg pool logs a dropped connection instead of exiting, and times out a dead one
status: backlog
parent: S-0101
owner: bytepunx
created: 2026-12-07T04:41:48Z
updated: 2026-12-07T04:41:48Z
transitions: []
stream: S-0101
tags: [keep, postgres]
touches: [keep/src/lib/pg-pool.ts, keep/spec/behavior/pg-pool.spec.ts, keep/package.json, keep/package-lock.json]
---
# T-0426 Keep's pg pool logs a dropped connection instead of exiting, and times out a dead one

## Work

Copy herald's `herald/src/lib/pg-pool.ts` to `keep/src/lib/pg-pool.ts`: `createPgPool`, `StreamBoundClient`, and the same bounds (2 s connect, 4 s query, 25 s cursor, 30 s idle). Put an `'error'` listener on the pool and on each client that logs at `warn`. Rewrite the header comment for keep and I-0079. Copy `herald/spec/behavior/pg-pool.spec.ts` to `keep/spec/behavior/pg-pool.spec.ts`. It covers the pool's options and bounds, both listeners, and the cursor bound.

In `keep/package.json`, raise `consequent-postgres` from `^2.0.4` to `^2.1.0`, so that `initialize({ pool })` takes a pool keep owns. Add `pg` as a direct dependency, as herald has it. Update `keep/package-lock.json` with npm.

This task waits for none: it is the base that the wiring and the integration spec build on.

## Done when

- `keep/src/lib/pg-pool.ts` exports `createPgPool` with herald's listeners and bounds.
- `keep/spec/behavior/pg-pool.spec.ts` passes under `flai test keep/spec/behavior/pg-pool.spec.ts`.
- `keep/package.json` asks for `consequent-postgres` `^2.1.0` and `pg`, and the lockfile resolves them.

## Notes
