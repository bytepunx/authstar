---
id: D-0037
title: "Keep stores a tenant's paymentFailureAttempts in its own signet bundle as stripe-payment-failure-attempts-<slug>, beside the Stripe secrets; an unreadable value reads as unset, so 3"
kind: decision
sources: [S-0005, T-0064]
topics: [billing, keep, signet]
paths: [keep/src/lib/stripe-config.ts, keep/src/lib/signet-stripe-config-store.ts, keep/src/routes/stripe-config.ts, docs/operators/index.md]
date: 2026-11-13
status: compacted
absorbed_by: ""
asked_again: []
cited: [TH-0049]
---

# D-0037 Keep stores a tenant's paymentFailureAttempts in its own signet bundle as stripe-payment-failure-attempts-<slug>, beside the Stripe secrets; an unreadable value reads as unset, so 3
