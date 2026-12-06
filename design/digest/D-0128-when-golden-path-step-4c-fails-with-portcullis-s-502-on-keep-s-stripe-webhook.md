---
id: D-0128
title: "When golden-path step 4c fails with portcullis's 502 on keep's Stripe webhook after keep's signet-coordinated restart, past S-0061's 10 s bound, the cause is I-0068, outside the story: record an instance and rerun the checks at the same head"
kind: cause
sources: [S-0069, I-0068, I-0056, I-0059, S-0075]
topics: [kluster, keep, integration, testing, billing]
paths: [integration/scripts/scenario-golden-path.sh, keep/src/routes/webhooks.ts, keep/src/lib/webhook-deadline.ts, keep/src/lib/stripe-client.ts, design/issues/I-0068-keep-s-stripe-webhook-after-its-signet-coordinated-restart-still-hangs-past-s.md]
date: 2026-12-03
status: active
absorbed_by: ""
asked_again: []
cited: [S-0076, T-0345, T-0351, TH-0145, TH-0159]
---

# D-0128 When golden-path step 4c fails with portcullis's 502 on keep's Stripe webhook after keep's signet-coordinated restart, past S-0061's 10 s bound, the cause is I-0068, outside the story: record an instance and rerun the checks at the same head

S-0069's first kluster checks, at c2833be, failed only at golden-path step 4c: "checkout.session.completed through portcullis (HTTP 502): {"error":"upstream unavailable"}". Keep had restarted under signet's restart lock after step 4c set its Stripe key; the webhook went ten seconds later and portcullis gave up about 31 s after that. The handler's write landed anyway: keep answered the subscription active, and tower held the role. S-0069 changed only `chart/` and `design/system/overview.md`, which the kluster deploy does not install (D-0115).

It is I-0056's hang again, after S-0061 closed I-0056 by bounding keep's webhook calls at 10 s (D-0104). S-0069's narrative records under Decisions: "Recorded the step 4c failure as a new issue, I-0068, rather than reopening I-0056: S-0061 closed that one with a 10 s bound, and this hang outlasted the bound." The suspected cause is still haberdasher's hash queue (I-0059).

So a story that did not touch keep or the golden path recorded an instance of I-0068 and asked for the deploy and checks again, without changing its code for it. S-0069 did, and its next deploy and checks, at 5bf6739, passed. The hang is intermittent, and only a fresh deploy's first checks run restarts keep before step 4c (D-0105).

S-0075 (accepted 2026-12-05) closed I-0068. Keep now runs each Stripe webhook under a 20 s deadline from its arrival, under portcullis's 30 s, in `keep/src/lib/webhook-deadline.ts`, and its Stripe client gives up after 10 s with no retries. I-0068's recorded fix: "The root cause stays unproven (I-0059); a recurrence now answers 500 within the deadline and names its step instead of a 502." S-0075's narrative names the likeliest step from I-0068's timeline: everything up to `subscription.create` completed, so "That leaves the unbounded `entitlements.publish` awaits ... The RabbitMQ publish just after keep's restart is the likeliest place."

So on a main that has S-0075, the same hang shows as keep's 500 `{"error":"stripe webhook passed its deadline"}`, and keep's log line `stripe webhook passed its deadline` gives its `step`. Record that step on I-0059 or the issue the 500 belongs to; a 502 from portcullis on step 4c after S-0075 is no longer I-0068 and needs its own look.

Source: S-0069 (`wip/archive/agents/S-0069.md` § Decisions, § Current state); I-0068; S-0075 (`wip/archive/agents/S-0075.md` § Decisions).
