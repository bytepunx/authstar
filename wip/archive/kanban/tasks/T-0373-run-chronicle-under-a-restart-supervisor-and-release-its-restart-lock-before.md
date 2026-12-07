---
id: T-0373
type: task
nature: improvement
title: Run chronicle under a restart supervisor and release its restart lock before the server exits
status: done
parent: S-0084
owner: bytepunx
created: 2026-12-05T20:14:00Z
updated: 2026-12-06T08:18:15Z
transitions:
  - to: ready
    at: 2026-12-06T08:09:36Z
    by: agent-S-0084
  - to: in-progress
    at: 2026-12-06T08:09:36Z
    by: agent-S-0084
  - to: done
    at: 2026-12-06T08:18:15Z
    by: agent-S-0084
stream: S-0084
tags: [chronicle]
touches: [chronicle/src/lib/restart-on-bundle-change.ts, chronicle/src/lib/restart-supervisor.ts, chronicle/src/restart-supervisor.ts, chronicle/src/server.ts, chronicle/Dockerfile, chronicle/spec/behavior/restart-on-bundle-change.spec.ts, chronicle/spec/behavior/restart-supervisor.spec.ts, chronicle/TESTING.md]
after: [T-0372]
usage:
  source: log
  seconds: 519
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 30
      output: 5838
      cache_read: 2835464
      cache_write: 24746
      cost: 0.8694
---
# T-0373 Run chronicle under a restart supervisor and release its restart lock before the server exits

## Work

It waits for T-0372, whose ADR this task builds to.

chronicle's image runs `node dist/server.js` as PID 1 (`chronicle/Dockerfile`). Its restart branch in `chronicle/src/server.ts` calls `shutdown('signet-bundle-change')`, whose `process.exit(0)` runs before `lock.release()`, so the lock is never released and every signet restart ends the container.

Copy tower's supervisor into chronicle, kept apart as ADR-0117 says, and adapt it:

- `chronicle/src/lib/restart-on-bundle-change.ts`: `RESTART_EXIT_CODE` (75) and `shutDownForRestart`, the close-then-bounded-release of D-0062, from `tower/src/lib/restart-on-bundle-change.ts`.
- `chronicle/src/lib/restart-supervisor.ts` and `chronicle/src/restart-supervisor.ts`, from tower's.
- `chronicle/src/server.ts`: the restart branch closes the app, the consumer, ClickHouse, and the workload client, releases the lock within its bound, and exits 75. SIGTERM and SIGINT still exit 0. Make the listening line `chronicle listening on :<port>`, so that `relisten_logged` matches it.
- `chronicle/Dockerfile`: `CMD ["node", "dist/restart-supervisor.js"]`, and drop the stale comment that no signet-client wiring exists.
- Specs under `chronicle/spec/behavior/`: the supervisor's, from `tower/spec/behavior/restart-supervisor.spec.ts`, and one for the restart branch that reproduces I-0062's chronicle half: the lock is released before the exit, and the exit code is 75.
- `chronicle/TESTING.md`: list the new specs.

## Done when

- A restart exit of chronicle's server is started again by the supervisor in the same process tree, and the lock is released before the exit, both shown by the new specs.
- `flai test` on the changed paths passes.

## Notes
