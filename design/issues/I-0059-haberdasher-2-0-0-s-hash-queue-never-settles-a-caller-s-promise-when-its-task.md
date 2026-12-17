---
id: I-0059
title: haberdasher 2.0.0's hash queue never settles a caller's promise when its task rejects, so a failed consequent command hangs its caller with nothing logged
class: defect
status: closed
count: 1
cost: 30m
first_reported: 2026-11-28T22:53:36Z
last_reported: 2026-11-28T22:53:36Z
updated: 2026-12-17T04:10:56Z
---

# I-0059 haberdasher 2.0.0's hash queue never settles a caller's promise when its task rejects, so a failed consequent command hangs its caller with nothing logged

## Description
haberdasher 2.0.0's hash queue never settles a caller's promise when its task rejects, so a failed consequent command hangs its caller with nothing logged

## Instances

### 2026-11-28T22:53:36Z
Story: S-0061.
Found by S-0061 while looking for I-0056's cause. In `keep/node_modules/haberdasher/dist/hashqueue.js`, `looper` awaits `item.task()` and resolves `item.deferred` on success. Its `catch` restarts the loop but never calls `item.deferred.reject`, so the promise `queue.push` returned stays pending forever and the error is dropped. consequent runs every command through this queue (`consequent/dist/apply.js` and `dispatch.js`: `q.add(qId, ...)`). consequent's `processCommand` turns a handler's own error into a rejected result, but the task still rejects when anything else in it throws. One example: an event handler that throws synchronously while `onSuccess` applies the events, since `immediateQueue.add` calls it inline. When that happens, the caller's `consequent.handle()` never settles, while other actors' commands carry on. That matches I-0056: keep's req-4 webhook never completed, logged nothing, and later requests were served. It is the leading hypothesis for I-0056, not proven: S-0061 could not reproduce the hang against real Postgres (T-0263) or in two kluster runs at af1312f. The fix belongs in haberdasher, which is outside this repository: reject `item.deferred` with the error in `looper`'s catch. Keep and tower then need a release of consequent that depends on the fixed haberdasher.

## Remediation

Story S-0109 remediates this issue, created from it at 2026-12-08T05:38:50Z.
Closed 2026-12-17T04:10:56Z: Fixed by S-0109: the operator published haberdasher 2.0.1 (arobson/haberdasher v2.0.1, c5f72c7), whose looper rejects the caller's promise with the task's error and runs the next task. keep, tower, and herald ask for haberdasher ^2.0.1 and their lockfiles resolve only 2.0.1; each service's spec/behavior/haberdasher-queue.spec.ts fails on 2.0.0 and passes on 2.0.1, and keep's also shows consequent.handle rejects when an event apply throws. No consequent release was needed: consequent asks for ^2.0.0.
