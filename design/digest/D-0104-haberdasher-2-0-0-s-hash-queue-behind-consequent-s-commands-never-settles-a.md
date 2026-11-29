---
id: D-0104
title: "haberdasher 2.0.0's hash queue, behind consequent's commands, never settles a caller's promise when its task rejects outside the handler, so the call hangs with nothing logged: bound the call, and fix it in haberdasher (I-0059)"
kind: cause
sources: [S-0061, I-0059, I-0056]
topics: [keep, node, code, all]
paths: [keep/src/lib/bounded-handle.ts, keep/src/routes/webhooks.ts, design/issues/I-0059-haberdasher-2-0-0-s-hash-queue-never-settles-a-caller-s-promise-when-its-task.md]
date: 2026-11-29
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0104 haberdasher 2.0.0's hash queue, behind consequent's commands, never settles a caller's promise when its task rejects outside the handler, so the call hangs with nothing logged: bound the call, and fix it in haberdasher (I-0059)

S-0061's agent found the hazard while reading for I-0056. Its narrative records under Decisions: "haberdasher 2.0.0's looper (keep/node_modules/haberdasher/dist/hashqueue.js), the queue behind consequent's commands, catches a rejected task and goes on without rejecting the caller's deferred, so the caller's promise never settles and nothing is logged."

Only a failure outside the command handler reaches it, such as fetching or persisting the actor: "consequent's processCommand turns a handler's own error into a rejected result." It is the leading hypothesis for I-0056's hang, not a proven cause. I-0056's evidence narrows that hang to `consequent.handle(stripeEventKey, 'stripeEvent.record')` in keep's webhook route, or the reply.

S-0061 recorded it as I-0059. The root fix, the looper rejecting the caller's promise, belongs in haberdasher, the operator's library outside this repository. Until then keep bounds each call on its webhook path at 10 s (D-0103). Any other service that awaits `consequent.handle` on a path that must answer is exposed the same way.

Source: S-0061 (`wip/archive/agents/S-0061.md` § Decisions), I-0059, I-0056.
