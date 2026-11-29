---
id: T-0209
type: task
nature: remediation
title: herald takes node-flakes 2.1.1 and handles a command across a backward clock step
status: done
parent: S-0034
owner: bytepunx
created: 2026-11-27T23:54:18Z
updated: 2026-11-29T07:57:40Z
transitions:
  - to: ready
    at: 2026-11-29T07:54:05Z
    by: agent-S-0034
  - to: in-progress
    at: 2026-11-29T07:54:05Z
    by: agent-S-0034
  - to: done
    at: 2026-11-29T07:57:40Z
    by: agent-S-0034
stream: S-0034
tags: [herald]
touches: [herald/package.json, herald/package-lock.json, herald/spec/behavior/clock-skew.spec.ts, herald/TESTING.md, herald/spec/lib/monotonic-clock.ts, herald/vitest.config.ts]
usage:
  source: log
  seconds: 215
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 33
      output: 6400
      cache_read: 2492209
      cache_write: 34255
      cost: 0.8799
---
# T-0209 herald takes node-flakes 2.1.1 and handles a command across a backward clock step

## Work

Move herald onto the `node-flakes` release that holds its last time on a backward clock step instead of throwing `NTP clock skew detected` (I-0033). The plan assumes that release is 2.1.1, published from `arobson/node-flakes` outside this repository, as the plan's thread on S-0034 asks; read the thread for the version the operator confirmed before you start.

- Raise `node-flakes` in `herald/package.json` to `^2.1.1`, and refresh `herald/package-lock.json` with the project's install script, so that both herald's own `node_modules/node-flakes` and the copy consequent 2.0.1 resolves through its `^2.1.0` range are 2.1.1. No nested `node-flakes` 2.1.0 may stay in the lockfile.
- Rewrite the first case of `herald/spec/behavior/clock-skew.spec.ts`. It now asserts that the raw clock stepping back throws; it must assert instead that two commands handled across a 5 s backward step both succeed and that the second event's id still sorts after the first. Run it once on 2.1.0 to see it fail, so that it reproduces I-0033, and note that in this task's Notes.
- Rewrite the I-0018 section of `herald/TESTING.md` to say that node-flakes no longer throws on a backward step, and that `spec/lib/monotonic-clock.ts` stays only to keep ids ordered in specs that compare them.

This task waits for no other task. It waits on the operator's release, which is not a task.

## Done when

- `herald/package.json` asks for `node-flakes` `^2.1.1`, and `herald/package-lock.json` resolves every `node-flakes` to 2.1.1.
- `herald/spec/behavior/clock-skew.spec.ts` passes under `flai test herald/spec/behavior/clock-skew.spec.ts`, and its backward-step case failed on 2.1.0.
- `herald/TESTING.md` says what fixed the throw.

## Notes

Run on node-flakes 2.1.0 (installed with `npm install node-flakes@2.1.0 --no-save`), `flai test herald/spec/behavior/clock-skew.spec.ts` failed, 1 failed and 136 passed: the second command rejected with `NTP clock skew detected` from `node_modules/node-flakes/dist/index.js:54`, reached through consequent's dispatch. On 2.1.1 it passes. This reproduces I-0033. The comments in `spec/lib/monotonic-clock.ts` and `vitest.config.ts` were stale too, so they were rewritten, and the task's touches were widened to cover them.
