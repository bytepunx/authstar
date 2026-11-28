---
id: D-0079
title: Keep's revenue summary gives MRR in the minor unit of the tenant's Stripe prices and no currency, so web's Revenue tile shows it divided by 100 with no currency symbol
kind: decision
sources: [S-0012]
topics: [web, keep, billing]
paths: [web/src/lib/components/RevenueSummaryTile.svelte, keep/src/routes/billing-reads.ts, design/adrs/0060-activity-feed-and-revenue-summary.md, docs/users/index.md]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0079 Keep's revenue summary gives MRR in the minor unit of the tenant's Stripe prices and no currency, so web's Revenue tile shows it divided by 100 with no currency symbol

Keep's `GET /tenants/{tenantSlug}/revenue-summary` (`keep/src/routes/billing-reads.ts`) returns MRR as one number in the minor unit of the tenant's Stripe prices, with no currency. That differs from ADR-0060's sketch, which shows `"mrr": { "amount": 0, "currency": "usd" }`. The plan-mapping list carries a currency, but reading it needs `billing:manage`, while the tile needs only `billing:read`.

S-0012 (accepted 2026-11-28) decided, in its narrative's Decisions: "Revenue shows MRR as minor units divided by 100 with no currency symbol: keep's revenue summary carries no currency, and the plan-mapping list that has one needs billing:manage."

`web/src/lib/components/RevenueSummaryTile.svelte` divides by 100 and labels the figure "in your Stripe prices' currency". `docs/users/index.md` says the same to users. A story that shows a currency must first add one to keep's revenue summary.

Source: S-0012 (`wip/archive/agents/S-0012.md` § Decisions).
