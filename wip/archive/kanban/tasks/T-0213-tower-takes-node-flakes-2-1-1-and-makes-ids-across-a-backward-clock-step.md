---
id: T-0213
type: task
nature: remediation
title: tower takes node-flakes 2.1.1 and makes ids across a backward clock step
status: done
parent: S-0034
owner: bytepunx
created: 2026-11-27T23:54:54Z
updated: 2026-11-29T07:57:46Z
transitions:
  - to: ready
    at: 2026-11-29T07:54:06Z
    by: agent-S-0034
  - to: in-progress
    at: 2026-11-29T07:54:06Z
    by: agent-S-0034
  - to: done
    at: 2026-11-29T07:57:46Z
    by: agent-S-0034
stream: S-0034
tags: [tower]
touches: [tower/package.json, tower/package-lock.json, tower/spec/behavior/clock-skew.spec.ts]
usage:
  source: log
  seconds: 220
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 18
      output: 3463
      cache_read: 1348486
      cache_write: 18535
      cost: 0.4761
---
# T-0213 tower takes node-flakes 2.1.1 and makes ids across a backward clock step

## Work

Move tower onto the `node-flakes` release that holds its last time on a backward clock step instead of throwing `NTP clock skew detected` (I-0033). The plan assumes that release is 2.1.1, published from `arobson/node-flakes` outside this repository, as the plan's thread on S-0034 asks; read the thread for the version the operator confirmed before you start.

- Raise `node-flakes` in `tower/package.json` to `^2.1.1`, and refresh `tower/package-lock.json` with the project's install script, so that both tower's own `node_modules/node-flakes` and the copy consequent 2.0.8 resolves through its `^2.1.0` range are 2.1.1. No nested `node-flakes` 2.1.0 may stay in the lockfile.
- Add `tower/spec/behavior/clock-skew.spec.ts`. tower's suite has no monotonic clock, so the spec steps `Date.now` back by 5 s itself and restores it after each case. It asserts that `createIdGenerator()` from `src/lib/ids.ts` makes a second account id after the step, different from and sorting after the first. Run it once on 2.1.0 to see it fail, so that it reproduces I-0033, and note that in this task's Notes.

This task waits for no other task. It waits on the operator's release, which is not a task.

## Done when

- `tower/package.json` asks for `node-flakes` `^2.1.1`, and `tower/package-lock.json` resolves every `node-flakes` to 2.1.1.
- `tower/spec/behavior/clock-skew.spec.ts` passes under `flai test tower/spec/behavior/clock-skew.spec.ts`, and failed on 2.1.0.

## Notes

Run on node-flakes 2.1.0, `flai test tower/spec/behavior/clock-skew.spec.ts` failed, 1 failed and 397 passed: `NTP clock skew detected` from `node_modules/node-flakes/dist/index.js:54`, through `src/lib/ids.ts:23`. On 2.1.1 it passes. This reproduces I-0033 in tower.
