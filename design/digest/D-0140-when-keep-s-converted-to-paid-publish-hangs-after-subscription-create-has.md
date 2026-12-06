---
id: D-0140
title: "When keep's converted-to-paid publish hangs after subscription.create has landed, Stripe's redelivery takes the already-exists branch and publishes nothing, so tower never gets the plan's role: S-0076 owns it (I-0069)"
kind: cause
sources: [S-0075, I-0069, S-0076]
topics: [keep, billing, node, integration, code]
paths: [keep/src/routes/webhooks.ts, keep/spec/behavior/webhook-partial-activation.spec.ts, design/issues/I-0069-golden-path-step-4c-intermittently-fails-keep-answers-checkout-session.md]
date: 2026-12-05
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0140 When keep's converted-to-paid publish hangs after subscription.create has landed, Stripe's redelivery takes the already-exists branch and publishes nothing, so tower never gets the plan's role: S-0076 owns it (I-0069)

S-0075's agent met this while bounding keep's whole Stripe webhook under a 20 s deadline. Its narrative records under Decisions: "T-0346's sub-agent saw: when the `converted-to-paid` publish itself hangs, `subscription.create` has already landed, so the redelivery takes the already-exists branch and publishes nothing. That predates this story and is S-0076's partial-activation work (`webhook-partial-activation.spec.ts`), so it is left to S-0076."

So a webhook that keep abandons at a bound after `subscription.create` leaves a paid subscription whose plan roles tower never gets, and Stripe's redelivery does not repair it. This is the shape of I-0069, golden-path step 4c's 500 with no role granted, which S-0076 remediates. A story that meets it leaves the fix to S-0076 rather than changing keep's already-exists branch itself.

Source: S-0075 (`wip/archive/agents/S-0075.md` § Decisions); I-0069; S-0076.
