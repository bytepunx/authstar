---
id: T-0220
type: task
nature: improvement
title: Give tower a restart supervisor that starts the server again on a restart-lock exit, so the container never exits for a restart
status: done
parent: S-0042
owner: bytepunx
created: 2026-11-28T00:03:07Z
updated: 2026-11-29T12:16:36Z
transitions:
  - to: ready
    at: 2026-11-29T12:13:09Z
    by: agent-S-0042
  - to: in-progress
    at: 2026-11-29T12:13:09Z
    by: agent-S-0042
  - to: done
    at: 2026-11-29T12:16:36Z
    by: agent-S-0042
stream: S-0042
tags: [tower]
touches: [tower/src/restart-supervisor.ts, tower/src/lib/restart-on-bundle-change.ts, tower/src/server.ts, tower/Dockerfile, tower/spec/behavior/restart-supervisor.spec.ts, tower/TESTING.md, tower/src/lib/restart-supervisor.ts]
usage:
  source: log
  seconds: 207
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 5
      output: 1342
      cache_read: 486290
      cache_write: 6448
      cost: 0.1757
---
# T-0220 Give tower a restart supervisor that starts the server again on a restart-lock exit, so the container never exits for a restart

## Work

Waits for no task: it is the first layer, beside the ADR.

- Export the restart exit code from `tower/src/lib/restart-on-bundle-change.ts` as a constant, `RESTART_EXIT_CODE`, with a value no crash gives, such as 75 (`EX_TEMPFAIL`).
- Make the restart branch of `tower/src/server.ts` exit with it after `shutDownForRestart`, in place of `process.exit(0)`. The SIGTERM branch keeps exiting 0.
- Write `tower/src/restart-supervisor.ts`. It spawns `process.execPath` with `dist/server.js` beside it and inherits stdio. When the child exits with `RESTART_EXIT_CODE`, it logs one line and spawns the child again at once. On any other exit code, it exits with that code. When the child is killed by a signal, it exits with 128 plus the signal's number. It forwards SIGTERM and SIGINT to the child and exits with the child's code once the child exits.
- Bound the respawns. More than a few restarts within a short window, such as 5 in 60s, exits non-zero, so that a restart loop still reaches the kubelet's back-off. Name the bound in a constant.
- Make `tower/Dockerfile`'s `CMD` `["node", "dist/restart-supervisor.js"]`, and fix its comment.
- Write `tower/spec/behavior/restart-supervisor.spec.ts`. It runs the supervisor against a fake server script the spec writes to a temporary folder, given through an injectable child path. Cover each case:
  - The child exits with the restart code twice and then stays up. The supervisor spawns it three times and has not exited. This is I-0041's cause: two restarts in a row, and the container's PID 1 is still running.
  - A child exit of 1 ends the supervisor with 1.
  - SIGTERM to the supervisor reaches the child, and the supervisor exits with the child's code.
  - Restarts past the bound end the supervisor non-zero.
- Add a case to `tower/spec/behavior/restart-on-bundle-change.spec.ts` that pins `RESTART_EXIT_CODE`.
- Write the supervisor's behaviour, and why it exists (I-0041), in `tower/TESTING.md` next to "Bounded restart-lock release".

## Done when

- `flai test` on the touched paths passes, with the new spec among them.
- `tower/Dockerfile` starts `dist/restart-supervisor.js`, and the image builds.
- The restart branch of `tower/src/server.ts` exits with `RESTART_EXIT_CODE`, and no other branch does.
- `tower/TESTING.md` describes the supervisor.

## Notes

The planner drafted this task. Its design is proposed on the plan's thread on S-0042.
