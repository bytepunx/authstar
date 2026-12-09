---
id: D-0151
title: A service's token-tenant check runs before every other check, so a spec that proved another tenant's id 404 now signs its token for the route's own tenant and asks for the other tenant's id
kind: decision
sources: [S-0095, T-0408, I-0005, S-0098, T-0423, TH-0166]
topics: [authorization, keep, herald, tower, node, code]
paths: [keep/src/lib/permissions.ts, keep/spec/behavior/billing-reads.spec.ts, keep/spec/behavior/coupons.spec.ts, keep/spec/behavior/plan-mappings.spec.ts, keep/spec/behavior/plan-mappings-role-backfill-wiring.spec.ts, keep/spec/behavior/token-tenant.spec.ts, herald/src/lib/permissions.ts, herald/spec/behavior/token-tenant.spec.ts, herald/spec/lib/internal-jwt.ts, tower/src/lib/permissions.ts, tower/src/routes/organizations.ts, tower/spec/behavior/token-tenant.spec.ts, tower/spec/lib/internal-jwt.ts, tower/spec/behavior/accounts.spec.ts, tower/spec/behavior/accounts-management.spec.ts, tower/spec/behavior/applications.spec.ts, tower/spec/behavior/invite-codes.spec.ts, tower/spec/behavior/tenants.spec.ts, tower/spec/behavior/adopt-tenant.spec.ts, tower/spec/integration/tenants.integration.spec.ts, tower/spec/integration/provisioning.integration.spec.ts]
date: 2026-12-07
status: active
absorbed_by: ""
asked_again: []
cited: [S-0098]
---

# D-0151 A service's token-tenant check runs before every other check, so a spec that proved another tenant's id 404 now signs its token for the route's own tenant and asks for the other tenant's id

S-0095 (accepted 2026-12-07) fixed I-0005: keep now refuses, with its generic 403 `{ error: 'forbidden' }`, a token whose protected-header `tenant` is not the route's `:tenantSlug`, before any grant, membership, or self-action check. S-0098 (accepted 2026-12-09) made herald and tower do the same, with the same generic 403. The rule itself is in `design/stories/keep/007-permission-enforcement-middleware.md`, `design/stories/tower/014-permission-enforcement-middleware.md`, and `design/stories/herald/006-permission-enforcement-middleware.md`, each under Tenant rule. This entry keeps what those designs leave out: what the check does to the existing specs.

S-0095's narrative, Decisions, for T-0408: "a token for another tenant gets keep's generic 403 forbidden, not chronicle's distinct message, which keeps keep's one fail-closed response. The tenant check comes before every other check, so the existing specs whose cases were 'another tenant's id is 404' now sign for the route's own tenant and ask for another tenant's id, which keeps what they test."

Before the fix, several keep specs sent an `acme` token to a `globex`, `other`, or `other-tenant` route and expected 404 for the missing record. With the tenant check first, those requests get 403 and no longer reach the record lookup. T-0408 rewrote them in `billing-reads.spec.ts`, `coupons.spec.ts`, `plan-mappings.spec.ts`, and `plan-mappings-role-backfill-wiring.spec.ts`. The token is now signed for the route's own tenant, and the case asks for an id that belongs to another tenant. `token-tenant.spec.ts` alone sends a token for one tenant to each route family under another and expects 403.

S-0098 met the same rewrite in herald and tower. Its narrative, Decisions, for T-0423: "cases the planner said should expect 403 (accounts, accounts-management, applications, invite-codes) instead sign for the route's tenant and keep their 404 or 201, as D-0151 records for keep; token-tenant.spec.ts alone asserts the 403." The planner's list also missed tower's `tenants.spec.ts`, `adopt-tenant.spec.ts`, `tenants.integration.spec.ts`, and `provisioning.integration.spec.ts`, which called non-`acme` routes with `acme` tokens; T-0423 fixed them the same way. In herald every spec signed an `acme` token for a `uniqueSlug` tenant, so T-0422 re-signed them before T-0424 added the check. Herald's and tower's specs sign for the route's tenant through `spec/lib/internal-jwt.ts`'s `tenant` override, as `herald/TESTING.md` and `tower/TESTING.md` say.

Chronicle's own check, in `chronicle/src/lib/auth.ts`, answers 403 `{ error: 'token is not for this tenant' }`. Keep, herald, and tower chose the generic message instead.

Source: S-0095 (`wip/archive/agents/S-0095.md` § Decisions), T-0408, I-0005; S-0098 (`wip/archive/agents/S-0098.md` § Decisions), T-0423, TH-0166.
