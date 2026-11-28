---
id: D-0075
title: "Web's new-plan-mapping form lists every active Stripe price, even one an active mapping already uses: an admin may map a price again with other roles"
kind: decision
sources: [S-0008, T-0022]
topics: [billing, web, sveltekit, keep]
paths: [web/src/routes/(admin)/billing/plan-mappings/new/+page.server.ts, web/src/routes/(admin)/billing/plan-mappings/new/+page.svelte, design/adrs/0110-keep-lists-a-tenant-s-active-stripe-prices-at-get-tenants-tenantslug-stripe.md]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0075 Web's new-plan-mapping form lists every active Stripe price, even one an active mapping already uses: an admin may map a price again with other roles

S-0008's planner proposed, in T-0022, that web's new-plan-mapping form leave out the Stripe prices an active mapping already uses. S-0008's agent cancelled T-0022 as a duplicate of T-0026 and did not carry that idea over. Its narrative's Decisions: "Did not filter out prices already used by an active mapping (T-0022's idea): not in the criteria or the ADR, and it would hide a price an admin maps again with other roles."

So the form lists every active price that keep's `GET /tenants/{tenantSlug}/stripe-prices` returns (ADR-0110). A later story that wants to hide prices already mapped needs criteria that ask for it, and must still let an admin map a price again with other roles.

Source: S-0008 (`wip/archive/agents/S-0008.md` § Decisions), T-0022.
