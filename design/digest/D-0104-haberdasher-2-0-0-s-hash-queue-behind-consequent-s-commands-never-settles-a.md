---
id: D-0104
title: "haberdasher 2.0.0's hash queue, behind consequent's commands, never settles a caller's promise when its task rejects outside the handler, so the call hangs with nothing logged: bound the call, and fix it in haberdasher (I-0059)"
kind: cause
sources: [S-0061, I-0059, I-0056, S-0109, TH-0204, TH-0264]
topics: [keep, tower, herald, node, dependencies, code, all]
paths: [keep/src/lib/bounded-handle.ts, keep/src/routes/webhooks.ts, design/issues/I-0059-haberdasher-2-0-0-s-hash-queue-never-settles-a-caller-s-promise-when-its-task.md, keep/package.json, tower/package.json, herald/package.json, keep/spec/behavior/haberdasher-queue.spec.ts, tower/spec/behavior/haberdasher-queue.spec.ts, herald/spec/behavior/haberdasher-queue.spec.ts, design/tech/tech-stack.md]
date: 2026-11-29
status: absorbed
absorbed_by: "design/tech/tech-stack.md#tower-keep-herald-node--event-sourced-services"
asked_again: []
cited: []
---

# D-0104 haberdasher 2.0.0's hash queue, behind consequent's commands, never settles a caller's promise when its task rejects outside the handler, so the call hangs with nothing logged: bound the call, and fix it in haberdasher (I-0059)

S-0061's agent found the hazard while reading for I-0056. Its narrative records under Decisions: "haberdasher 2.0.0's looper (keep/node_modules/haberdasher/dist/hashqueue.js), the queue behind consequent's commands, catches a rejected task and goes on without rejecting the caller's deferred, so the caller's promise never settles and nothing is logged."

Only a failure outside the command handler reaches it, such as fetching or persisting the actor: "consequent's processCommand turns a handler's own error into a rejected result." It is the leading hypothesis for I-0056's hang, not a proven cause. I-0056's evidence narrows that hang to `consequent.handle(stripeEventKey, 'stripeEvent.record')` in keep's webhook route, or the reply.

S-0061 recorded it as I-0059. The root fix, the looper rejecting the caller's promise, belongs in haberdasher, the operator's library outside this repository. Until then keep bounds each call on its webhook path at 10 s (D-0103). Any other service that awaits `consequent.handle` on a path that must answer is exposed the same way.

## Fixed in haberdasher 2.0.1 (S-0109)

S-0109's planner asked on TH-0204 whether the operator would publish haberdasher 2.0.1 or the story should patch 2.0.0 in this repository with `patch-package`. A patch would have meant three copies of one fix, a `postinstall` step in each service, and new cover in `scripts/check-install-scripts.sh` and `design/tech/npm.md`. Publishing needs the operator's npm credentials, so the question was the operator's alone, and S-0109 held every task until it was answered (TH-0264).

The operator chose the publish on 2026-12-17: "haberdasher 2.0.1 is on npm now, published by the operator. There is no patch-package." It is tag `v2.0.1`, commit `c5f72c7`, in arobson/haberdasher. Its `looper` calls `item.deferred.reject(err)` when a task rejects or throws, then runs the next task.

keep, tower, and herald now ask for haberdasher `^2.0.1`, and their lockfiles resolve only 2.0.1. Each has `spec/behavior/haberdasher-queue.spec.ts`, which fails on 2.0.0 and passes on 2.0.1. keep's spec also checks that `consequent.handle` rejects when an event apply throws, built on `spec/lib/memory-adapters.ts`. tower and herald test the queue directly: their in-memory consequent loads only `dist/actors`, so a throwing actor would need a fixture of its own. No consequent release was needed, because consequent asks for `haberdasher` `^2.0.0`. S-0109 closed I-0059.

Source: S-0061 (`wip/archive/agents/S-0061.md` § Decisions), I-0059, I-0056, S-0109 (`wip/archive/agents/S-0109.md` § Decisions), TH-0204, TH-0264.
