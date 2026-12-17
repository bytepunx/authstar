---
id: T-0452
type: task
nature: remediation
title: herald resolves haberdasher 2.0.1, and a spec shows a rejecting hash-queue task rejects its caller
status: done
parent: S-0109
owner: bytepunx
created: 2026-12-09T00:17:59Z
updated: 2026-12-17T04:10:38Z
transitions:
  - to: ready
    at: 2026-12-17T04:06:05Z
    by: agent-S-0109
  - to: in-progress
    at: 2026-12-17T04:06:05Z
    by: agent-S-0109
  - to: done
    at: 2026-12-17T04:10:38Z
    by: agent-S-0109
stream: S-0109
tags: [herald]
touches: [herald/package.json, herald/package-lock.json, herald/spec/behavior/haberdasher-queue.spec.ts]
usage:
  source: log
  seconds: 273
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 19
      output: 3129
      cache_read: 1181997
      cache_write: 26322
      cost: 0.4968
---
# T-0452 herald resolves haberdasher 2.0.1, and a spec shows a rejecting hash-queue task rejects its caller

## Work

herald runs its commands through consequent 2.0.1 and haberdasher 2.0.0 too, which I-0059 does not name. Write `herald/spec/behavior/haberdasher-queue.spec.ts`, the spec T-0449 writes for keep: a hash queue task that rejects must reject the promise `add` returned, and a later task under the same id must still resolve. Run it against haberdasher 2.0.0 first and see it time out. Where a consequent-level case fits with `spec/lib/in-memory-consequent.ts`, add one where an event apply throws and expect `consequent.handle()` to reject.

Then make herald ask for `haberdasher` `^2.0.1` in `herald/package.json` and refresh `herald/package-lock.json` with npm, so that no nested 2.0.0 remains (`npm ls haberdasher`). This assumes the fixed 2.0.1 is published; if the plan's thread settles on a patch kept in this repository instead, apply that here and name its file in this task's touches.

Waits for nothing: it changes only herald's files, so it runs beside T-0449.

## Done when

- `herald/spec/behavior/haberdasher-queue.spec.ts` fails against haberdasher 2.0.0 and passes against the fix.
- `npm ls haberdasher` in `herald` lists only the fixed version.
- `flai test` on the changed paths passes.

## Notes
