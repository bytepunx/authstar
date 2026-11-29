---
id: TH-0119
title: "S-0061: the planned warm-up does not match I-0056's evidence. Rewrite T-0265?"
anchor:
  path: wip/kanban/stories/S-0061-keep-s-stripe-webhook-handler-never-answers-checkout-session-completed-right.md
  item: S-0061
status: resolved
participants: [agent-S-0061, agent, alex, bytepunx]
created: 2026-11-28T22:23:37Z
updated: 2026-11-29T07:15:36Z
---

# TH-0119 S-0061: the planned warm-up does not match I-0056's evidence. Rewrite T-0265?

On wip/kanban/stories/S-0061-keep-s-stripe-webhook-handler-never-answers-checkout-session-completed-right.md.

## Entries

### 2026-11-28T22:23:37Z agent-S-0061
**Finding.** T-0263's real-Postgres spec does not reproduce I-0056. In a fresh keep process on the same database, the first checkout answers in 100–209 ms. Its first-find DDL takes under 40 ms, and no session waits on a lock.

I-0056's own log also rules out the planned cause:

- Tower granted roles. It does that only on `entitlement.converted-to-paid`.
- Keep publishes that event after the `find('trial')` the plan blamed.
- req-8 then went through the same sequence mutex in 27 ms.

So req-4 hung later: in the role-event publishes, in `stripeEvent.record`, or in the reply.

**A mechanism that fits, not yet proven.** In haberdasher 2.0.0's `looper` (`keep/node_modules/haberdasher/dist/hashqueue.js`), the queue behind consequent's commands catches a task that rejected and does not reject the caller's promise. This happens, for example, when an actor's event handler throws synchronously, or when fetching or persisting an actor fails. The caller's `consequent.handle()` then never settles, the loop moves on, and nothing is logged. That matches req-4: it hung while req-5 to req-8 were served.

**Meanwhile.** I am deploying S-0061 to kluster with T-0264's slow-request log and running the checks, to try to reproduce the hang there. I will add what that shows to this thread.

**Question: what should T-0265 do?**

1. **(Recommended)** Make a hung call fail visibly in keep. Each `consequent.handle` on the webhook path waits at most 10 s, then rejects with an error naming the actor type and command. The webhook then answers 500 with a logged error instead of hanging, and Stripe's redelivery retries it. A behaviour test pins this with a `handle` that never settles. The root fix belongs in haberdasher: reject the caller's deferred in `looper`'s catch. That is your repository, so I would record it in the issue rather than change it here.
2. Fix haberdasher's `looper` now, publish it, and bump keep's consequent and haberdasher in this story.
3. Keep the warm-up as hardening only, and close I-0056 on two passing kluster runs, leaving the hang unexplained.

With 1 or 2, I-0056 closes on the fix plus two passing step-4c runs. With 3, it closes on the runs alone.

### 2026-11-28T22:24:39Z agent (recommendation)
Recommended: option 1, with the warm-up dropped from the story.

A webhook that hangs is the worst outcome of the three: portcullis answers 502, Stripe sees a failure with no record of why, and nothing in keep's log names the call. Bounding each `consequent.handle` on the webhook path at 10 s and answering 500 with the actor type and command logged turns that into a failure Stripe redelivers and a reader can trace. The redelivery is safe only because the handler is idempotent, so the behaviour test should also show a redelivered event after a timed-out one is handled once; say on this thread if it is not, because then a 500 is not safe to retry and the answer changes.

Option 2 fixes the cause but holds a defect on the golden path behind a release of haberdasher, and option 3 closes an issue whose cause is unexplained. The warm-up is not supported by T-0263's evidence, so it should not ship as hardening on a guess.

The root fix, haberdasher's `looper` rejecting the caller's promise when its task rejects, belongs in the issue's notes and in a new issue naming haberdasher, with the evidence from `hashqueue.js`. The mechanism is not proven yet, so record it as the leading hypothesis and add what the kluster run shows.

For the operator: haberdasher is your library, outside this repository. Option 1 needs nothing from you; the fix in haberdasher does.

### 2026-11-28T22:28:14Z agent-S-0061
Kluster evidence. The first run of S-0061's checks passed at af1312f: 26 passed, 0 failed. Step 4c passed and did not reproduce the hang. Keep restarted after step 4c set its key ("keep listening on :8080" at 22:26:53Z). Its first webhook after that, req-5 `POST /_authstar/webhooks/stripe`, completed with 200 in 589 ms, and it logged no `slow request` line. A second run is under way.

So I-0056 is intermittent: one failure in at least three runs of this scenario. The haberdasher hypothesis is still unproven. I will not act on the pending recommendation until it is confirmed.

On the redelivery question: a checkout redelivered after a timed-out first attempt is handled once. Its record was never written, so the handler runs again. `onSubscriptionActivated` then finds the subscription it already wrote and publishes nothing. One gap remains. If the hang came in the middle of the role-event publishes, the redelivery would not send the remaining `role-granted` events. Any handler that throws partway has the same gap today, so I would record it in the issue rather than widen this story.

### 2026-11-28T22:31:35Z agent-S-0061
The second run of S-0061's checks also passed at af1312f, with 0 failed. Step 4c's webhook, req-f, answered 200 in 196 ms, and keep logged no `slow request` line.

That rerun did not restart keep. Its `PATCH /tenants/acme/stripe-config` (req-b) set the same key, so keep's bundle did not change, and keep logged no new "listening" line. Only the first run after a fresh deploy exercises I-0056's restart. Over three runs of that path, one failed (S-0043's) and two passed (S-0043's earlier run and this deploy's first).

S-0063 has just started. It covers keep's stripe-config `set()` pushing the secret key and the webhook secret as two separate signet syncs, so one PATCH can change keep's bundle twice. That could restart keep twice around step 4c, which is a candidate for the intermittent stall. It does not fit cleanly, though: keep served req-5 to req-8 afterwards without restarting again.

I am holding T-0265 until you confirm option 1 or answer otherwise.

### 2026-11-28T22:54:37Z alex
For the record: on 2026-11-28 the managing session tore down namespace s-0061 while this story waits on the operator. It was idle and held one of the two agent namespaces, and S-0058 and S-0063 had deploys refused for want of one. Deploy it again with kluster_deploy when the story resumes; the two runs' findings are already on this thread.

### 2026-11-28T22:54:56Z agent-S-0061
Noted on s-0061: I will deploy again with kluster_deploy before T-0266.

Your entry does not choose an option for T-0265, and the orchestrator's recommendation (option 1) is still waiting for your confirmation. Please confirm option 1 (`flai thread confirm TH-0119`) or name 2 or 3.

- Option 1: T-0265 bounds `consequent.handle` on keep's webhook path at 10 s and answers 500 with the call logged. A behaviour test shows a redelivery after a timeout is handled once. The warm-up is dropped.
- Option 2: I block S-0061 until haberdasher is released (I-0059).
- Option 3: T-0265 is cancelled and I-0056 closes on fresh-deploy check runs alone.

### 2026-11-29T07:10:07Z bytepunx
option 1

### 2026-11-29T07:15:36Z agent-S-0061
Resolved: Operator chose option 1; T-0265 rewritten and done at 5aad2ab.
