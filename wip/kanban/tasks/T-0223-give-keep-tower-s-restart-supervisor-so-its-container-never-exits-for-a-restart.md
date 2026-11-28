---
id: T-0223
type: task
nature: improvement
title: Give keep tower's restart supervisor, so its container never exits for a restart
status: backlog
parent: S-0042
owner: bytepunx
created: 2026-11-28T00:03:29Z
updated: 2026-11-28T00:03:29Z
transitions: []
stream: S-0042
tags: [keep]
touches: [keep/src/restart-supervisor.ts, keep/src/lib/restart-on-bundle-change.ts, keep/src/server.ts, keep/Dockerfile, keep/spec/behavior/restart-supervisor.spec.ts, keep/spec/behavior/restart-on-bundle-change.spec.ts, keep/TESTING.md]
after: [T-0220]
---
# T-0223 Give keep tower's restart supervisor, so its container never exits for a restart

## Work

Waits for T-0220: it copies tower's supervisor, its exit code, and its spec once they pass, as S-0038 copied tower's bounded release to keep. It shares no path with T-0220 or with herald's task, so it runs beside herald's.

- Export `RESTART_EXIT_CODE` from `keep/src/lib/restart-on-bundle-change.ts`, with the same value as tower's.
- Make the restart branch of `keep/src/server.ts` exit with it in place of `process.exit(0)`. The SIGTERM branch keeps exiting 0.
- Copy `tower/src/restart-supervisor.ts` to `keep/src/restart-supervisor.ts`.
- Make `keep/Dockerfile`'s `CMD` `["node", "dist/restart-supervisor.js"]`.
- Copy tower's supervisor spec to `keep/spec/behavior/restart-supervisor.spec.ts`, and add the `RESTART_EXIT_CODE` case to `keep/spec/behavior/restart-on-bundle-change.spec.ts`.
- Describe the supervisor in `keep/TESTING.md`.

## Done when

- `flai test` on the touched paths passes.
- `keep/Dockerfile` starts `dist/restart-supervisor.js`.
- keep's restart branch exits with `RESTART_EXIT_CODE`.
- `keep/src/restart-supervisor.ts` matches tower's but for comments that name the service.

## Notes

The planner drafted this task.
