---
id: T-0408
type: task
nature: remediation
title: Keep refuses a token whose tenant is not the route's tenantSlug, on every route that reads it
status: backlog
parent: S-0095
owner: bytepunx
created: 2026-12-06T07:26:13Z
updated: 2026-12-06T07:26:13Z
transitions: []
stream: S-0095
tags: [keep, security]
touches: [keep/src/lib/permissions.ts, keep/src/routes/checkout-sessions.ts, keep/src/routes/portal-sessions.ts, keep/src/routes/plan-mappings.ts, keep/spec/behavior/billing-reads.spec.ts, keep/spec/behavior/coupons.spec.ts, keep/spec/behavior/plan-mappings.spec.ts, keep/spec/behavior/plan-mappings-role-backfill-wiring.spec.ts, keep/spec/behavior/stripe-prices.spec.ts]
after: [T-0407]
---
# T-0408 Keep refuses a token whose tenant is not the route's tenantSlug, on every route that reads it

## Work

Export one helper from `keep/src/lib/permissions.ts` that says whether the verified claims' `tenant` (the protected-header hint, ADR-0089) is the route's `:tenantSlug`. Model it on chronicle's check in `chronicle/src/lib/auth.ts`. Use it to answer the same generic 403 `{ error: 'forbidden' }` keep gives today:

- in `requirePermission` and `requireOrganizationAccess`, before the grant or membership check
- in the self-action branches of `POST /tenants/:tenantSlug/checkout-sessions` (`keep/src/routes/checkout-sessions.ts`) and `POST /tenants/:tenantSlug/accounts/:accountId/portal-sessions` (`keep/src/routes/portal-sessions.ts`), so that a self-action needs the route's tenant as well as the account
- in `canListPlanMappings` (`keep/src/routes/plan-mappings.ts`), so that `billing:manage` lists only its own tenant's mappings

Leave `POST /tenants/:tenantSlug/usage-records` and the webhook route as they are: neither reads an internal JWT.

Then run keep's behavior tier. Some existing specs send an `acme` token to `other`, `globex`, or `other-tenant` routes and now get 403 where they expected 404 or 200. Fix each by sending a token for the route's tenant where the spec tests something else, or by expecting 403 where it tests cross-tenant access. Never loosen the check to keep a spec passing.

Waits for T-0407, whose spec this change makes pass.

## Done when

- `keep/spec/behavior/token-tenant.spec.ts` passes in full.
- `requirePermission`, `requireOrganizationAccess`, both self-action branches, and `canListPlanMappings` refuse a token for another tenant through the one helper.
- `flai test` on the changed paths passes keep's behavior tier.

## Notes
