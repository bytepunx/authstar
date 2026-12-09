---
id: D-0151
title: A service's token-tenant check runs before every other check, so a spec that proved another tenant's id 404 now signs its token for the route's own tenant and asks for the other tenant's id
kind: decision
sources: [S-0095, T-0408, I-0005]
topics: [authorization, keep, node, code]
paths: [keep/src/lib/permissions.ts, keep/spec/behavior/billing-reads.spec.ts, keep/spec/behavior/coupons.spec.ts, keep/spec/behavior/plan-mappings.spec.ts, keep/spec/behavior/plan-mappings-role-backfill-wiring.spec.ts, keep/spec/behavior/token-tenant.spec.ts, herald/src/lib/permissions.ts, tower/src/lib/permissions.ts]
date: 2026-12-07
status: active
absorbed_by: ""
asked_again: []
cited: [S-0098]
---

# D-0151 A service's token-tenant check runs before every other check, so a spec that proved another tenant's id 404 now signs its token for the route's own tenant and asks for the other tenant's id

S-0095 (accepted 2026-12-07) fixed I-0005: keep now refuses, with its generic 403 `{ error: 'forbidden' }`, a token whose protected-header `tenant` is not the route's `:tenantSlug`, before any grant, membership, or self-action check. The rule itself is in `design/stories/keep/007-permission-enforcement-middleware.md` § Tenant rule. This entry keeps what that design leaves out: what the check did to the existing specs.

S-0095's narrative, Decisions, for T-0408: "a token for another tenant gets keep's generic 403 forbidden, not chronicle's distinct message, which keeps keep's one fail-closed response. The tenant check comes before every other check, so the existing specs whose cases were 'another tenant's id is 404' now sign for the route's own tenant and ask for another tenant's id, which keeps what they test."

Before the fix, several keep specs sent an `acme` token to a `globex`, `other`, or `other-tenant` route and expected 404 for the missing record. With the tenant check first, those requests get 403 and no longer reach the record lookup. T-0408 rewrote them in `billing-reads.spec.ts`, `coupons.spec.ts`, `plan-mappings.spec.ts`, and `plan-mappings-role-backfill-wiring.spec.ts`. The token is now signed for the route's own tenant, and the case asks for an id that belongs to another tenant. `token-tenant.spec.ts` alone sends a token for one tenant to each route family under another and expects 403.

Chronicle's own check, in `chronicle/src/lib/auth.ts`, answers 403 `{ error: 'token is not for this tenant' }`. Keep chose its generic message instead. S-0098 adds the same check to herald and tower (TH-0166), and its specs that test a cross-tenant id meet the same rewrite.

Source: S-0095 (`wip/archive/agents/S-0095.md` § Decisions), T-0408, I-0005.
