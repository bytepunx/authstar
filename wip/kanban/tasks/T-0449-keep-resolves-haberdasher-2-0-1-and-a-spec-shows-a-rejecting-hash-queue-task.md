---
id: T-0449
type: task
nature: remediation
title: keep resolves haberdasher 2.0.1, and a spec shows a rejecting hash-queue task rejects its caller
status: backlog
parent: S-0109
owner: bytepunx
created: 2026-12-09T00:17:48Z
updated: 2026-12-09T00:17:48Z
transitions: []
stream: S-0109
tags: [keep]
touches: [keep/package.json, keep/package-lock.json, keep/spec/behavior/haberdasher-queue.spec.ts, keep/src/lib/bounded-handle.ts]
---
# T-0449 keep resolves haberdasher 2.0.1, and a spec shows a rejecting hash-queue task rejects its caller

## Work

Write `keep/spec/behavior/haberdasher-queue.spec.ts`. It builds a hash queue with haberdasher's `queue`, adds a task that rejects, and expects the promise `add` returned to reject with that error, then adds a task under the same id and expects it to resolve, so the queue still serves after a failure. Run it against haberdasher 2.0.0 first and see it time out: that is I-0059 reproduced. Where a consequent-level case fits with `spec/lib/in-memory-consequent.ts`, add one where an event apply throws and expect `consequent.handle()` to reject.

Then make keep ask for `haberdasher` `^2.0.1` in `keep/package.json` and refresh `keep/package-lock.json` with npm, so that no nested 2.0.0 remains (`npm ls haberdasher`). This assumes the fixed 2.0.1 is published; if the plan's thread settles on a patch kept in this repository instead, apply that here and name its file in this task's touches.

Rewrite the I-0059 lines of the comment in `keep/src/lib/bounded-handle.ts`: the bound stays as a defence, and I-0059 is fixed by haberdasher 2.0.1.

Waits for nothing: it changes only keep's files.

## Done when

- `keep/spec/behavior/haberdasher-queue.spec.ts` fails against haberdasher 2.0.0 and passes against the fix.
- `npm ls haberdasher` in `keep` lists only the fixed version.
- `flai test` on the changed paths passes.

## Notes
