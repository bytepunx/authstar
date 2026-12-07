---
id: D-0140
title: "When keep's converted-to-paid publish hangs after subscription.create has landed, Stripe's redelivery takes the already-exists branch and publishes nothing, so tower never gets the plan's role: S-0076 owns it (I-0069)"
kind: cause
sources: [S-0075, I-0069, S-0076, TH-0159]
topics: [keep, billing, node, integration, testing, kluster, code]
paths: [keep/src/routes/webhooks.ts, keep/src/actors/subscription_actor.ts, keep/spec/behavior/webhook-partial-activation.spec.ts, integration/scripts/scenario-golden-path.sh, design/stories/keep/002-stripe-webhook-handling.md, design/issues/I-0069-golden-path-step-4c-intermittently-fails-keep-answers-checkout-session.md]
date: 2026-12-05
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0140 When keep's converted-to-paid publish hangs after subscription.create has landed, Stripe's redelivery takes the already-exists branch and publishes nothing, so tower never gets the plan's role: S-0076 owns it (I-0069)

S-0075's agent met this while bounding keep's whole Stripe webhook under a 20 s deadline. Its narrative records under Decisions: "T-0346's sub-agent saw: when the `converted-to-paid` publish itself hangs, `subscription.create` has already landed, so the redelivery takes the already-exists branch and publishes nothing. That predates this story and is S-0076's partial-activation work (`webhook-partial-activation.spec.ts`), so it is left to S-0076."

So a webhook that keep abandoned at a bound after `subscription.create` left a paid subscription whose plan roles tower never got, and Stripe's redelivery did not repair it. This is the shape of I-0069, golden-path step 4c's 500 with no role granted.

S-0076 (accepted 2026-12-06) fixed it and closed I-0069, as the operator chose on TH-0159 (D-0143): option A, a pending-activation mark, and option C, golden-path redelivery on a 500 only. I-0069's fix: "keep now marks a new subscription activationPending until converted-to-paid and the grants are published. An activation that finds the mark set, with the entitlement granted, publishes them, so a redelivery completes a grant that the 10 s bound or the 20 s deadline cut off after subscription.create." The rule is in `design/stories/keep/002-stripe-webhook-handling.md` § Entitlement publishing, and `keep/spec/behavior/webhook-partial-activation.spec.ts` reproduces it three ways.

Golden-path step 4c now redelivers `checkout.session.completed` on a 500, as Stripe does, logging each 500 as a NOTE (`STRIPE_REDELIVERY_TRIES`, `_PAUSE_SECONDS`, `_WINDOW_SECONDS` in `integration/scripts/scenario-golden-path.sh`). S-0076's narrative records: "T-0350's sub-agent passes a 200 duplicate on a redelivery, not on the first try: such a duplicate means the handler the 500 abandoned finished and recorded the event, and tower's role check decides." So a 500 at step 4c followed by a granted role is no longer a failure. A 200 duplicate on the first try, or a role still missing after the redeliveries, is.

What stalled the call in I-0069 was never named: "T-0345 could not name the stalled call: keep's logs from s-0068 are gone. The fix does not depend on it." S-0076's own checks did not restart keep, so the 500 path was not exercised live. A 502 from portcullis after keep's restart is I-0068's, not this (D-0128).

Source: S-0075 (`wip/archive/agents/S-0075.md` § Decisions); I-0069; S-0076 (`wip/archive/agents/S-0076.md` § Decisions); TH-0159.
