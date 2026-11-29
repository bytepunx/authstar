---
id: D-0103
title: "S-0061: the planned warm-up does not match I-0056's evidence. Rewrite T-0265: option 1"
kind: recommendation
sources: [TH-0119, S-0061, I-0056]
topics: [keep, billing, node, testing, kluster, code, all]
paths: [keep/src/routes/webhooks.ts, keep/src/lib/bounded-handle.ts, keep/spec/behavior/bounded-handle.spec.ts, keep/src/lib/consequent-sequence-provider.ts, keep/spec/behavior/webhook-hung-call.spec.ts, keep/spec/integration/webhook-after-restart.integration.spec.ts, keep/src/lib/slow-request-log.ts, keep/spec/behavior/slow-request-log.spec.ts, keep/src/lib/build-app.ts, keep/TESTING.md, design/issues/I-0056-keep-s-stripe-webhook-handler-never-answers-checkout-session-completed-right.md, design/issues/I-0059-haberdasher-2-0-0-s-hash-queue-never-settles-a-caller-s-promise-when-its-task.md]
date: 2026-11-29
status: absorbed
absorbed_by: "design/stories/keep/002-stripe-webhook-handling.md#each-stripe-event-is-handled-once"
asked_again: []
cited: []
---

# D-0103 S-0061: the planned warm-up does not match I-0056's evidence. Rewrite T-0265: option 1

Keep's Stripe webhook path waits at most 10 s on each `consequent.handle`, then answers 500 naming the actor type and command, so a hung call fails visibly and Stripe redelivers it. No warm-up of consequent's search adapters ships. This is how S-0061 (accepted 2026-11-29) settled I-0056, on the operator's answer to TH-0119.

The planned fix was a warm-up of the search adapters' first-find DDL. T-0263's real-Postgres spec did not confirm it. A fresh keep process on the same database answered its first checkout in 100-209 ms, its first `find('trial')` took 36-37 ms, and no session waited on a lock. S-0061's agent asked on TH-0119 and recommended option 1, the bound, with the warm-up dropped.

The operator, bytepunx, answered TH-0119 at 2026-11-29T07:10:07Z:

```text
option 1
```

S-0061's narrative records under Decisions: "Operator chose option 1 on TH-0119: T-0265 bounds each consequent.handle on keep's webhook path at 10 s and answers 500 naming the actor and command, with a test that a redelivery after a timeout is handled once. The warm-up is dropped. The root fix stays in haberdasher (I-0059)."

The bound wraps the sequence provider's increment too (`keep/src/lib/consequent-sequence-provider.ts`), "so a hung call rejects and releases that scope's per-key mutex chain instead of wedging every later grant for the scope." `keep/spec/behavior/webhook-hung-call.spec.ts` shows a never-settling call now answers 500 and the redelivery publishes once. The 500 is safe to retry only because the handler is idempotent.

The cause is still unproven: the hang never reproduced, and S-0061 ticked its first criterion on the effect. The leading hypothesis is haberdasher's queue (D-0104).

Source: TH-0119, S-0061 (`wip/archive/agents/S-0061.md` § Decisions), I-0056.
