---
id: T-0222
type: task
nature: improvement
title: Give herald tower's restart supervisor, so its container never exits for a restart
status: done
parent: S-0042
owner: bytepunx
created: 2026-11-28T00:03:24Z
updated: 2026-11-29T12:17:47Z
transitions:
  - to: ready
    at: 2026-11-29T12:13:09Z
    by: agent-S-0042
  - to: in-progress
    at: 2026-11-29T12:13:09Z
    by: agent-S-0042
  - to: done
    at: 2026-11-29T12:17:47Z
    by: agent-S-0042
stream: S-0042
tags: [herald]
touches: [herald/src/restart-supervisor.ts, herald/src/lib/restart-on-bundle-change.ts, herald/src/server.ts, herald/Dockerfile, herald/spec/behavior/restart-supervisor.spec.ts, herald/TESTING.md, herald/src/lib/restart-supervisor.ts]
after: [T-0220]
usage:
  source: log
  seconds: 278
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 10
      output: 2471
      cache_read: 895488
      cache_write: 11873
      cost: 0.3235
---
# T-0222 Give herald tower's restart supervisor, so its container never exits for a restart

## Work

Waits for T-0220: it copies tower's supervisor, its exit code, and its spec once they pass, as S-0038 copied tower's bounded release to herald. It shares no path with T-0220.

- Export `RESTART_EXIT_CODE` from `herald/src/lib/restart-on-bundle-change.ts`, with the same value as tower's.
- Make the restart branch of `herald/src/server.ts` exit with it in place of `process.exit(0)`. The SIGTERM branch keeps exiting 0.
- Copy `tower/src/restart-supervisor.ts` to `herald/src/restart-supervisor.ts`.
- Make `herald/Dockerfile`'s `CMD` `["node", "dist/restart-supervisor.js"]`.
- Copy tower's supervisor spec to `herald/spec/behavior/restart-supervisor.spec.ts`, and add the `RESTART_EXIT_CODE` case to `herald/spec/behavior/restart-on-bundle-change.spec.ts`.
- Describe the supervisor in `herald/TESTING.md`.

## Done when

- `flai test` on the touched paths passes.
- `herald/Dockerfile` starts `dist/restart-supervisor.js`.
- herald's restart branch exits with `RESTART_EXIT_CODE`.
- `herald/src/restart-supervisor.ts` matches tower's but for comments that name the service.

## Notes

The planner drafted this task.
