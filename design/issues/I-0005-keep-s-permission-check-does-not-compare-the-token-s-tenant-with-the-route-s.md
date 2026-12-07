---
id: I-0005
title: Keep's permission check does not compare the token's tenant with the route's tenantSlug
class: impression
status: closed
count: 1
cost: 10m
first_reported: 2026-11-06T17:53:30Z
last_reported: 2026-11-06T17:53:30Z
updated: 2026-12-07T02:08:10Z
---

# I-0005 Keep's permission check does not compare the token's tenant with the route's tenantSlug

## Description
Keep's permission check does not compare the token's tenant with the route's tenantSlug

## Instances

### 2026-11-06T17:53:30Z
Story: S-0008.
Found by reading the code while writing S-0008's stripe-prices route; nothing was run. `keep/src/lib/permissions.ts` `requirePermission(grant)` checks only `enrichmentStatus === 'ok'` and that `permissions` includes the grant. `build-app.ts` verifies the internal JWT with the key of the tenant named in the token's own header (`perTenantJwksKeyProvider`). Nothing seen compares that tenant with the `:tenantSlug` in the path. If that holds, a `billing:manage` token minted for tenant A would be accepted on `/tenants/B/...` routes, as long as keep is reached other than through portcullis on B's host. S-0008's new `GET /tenants/{tenantSlug}/stripe-prices` inherits the same check. To confirm: send a behavior-test request with a token for tenant A to a route under tenant B, and check whether portcullis's routing prevents such a request from reaching keep.

## Remediation

Story S-0095 remediates this issue, created from it at 2026-12-05T23:51:14Z.
Closed 2026-12-07T02:08:10Z: Fixed by S-0095. keep/src/lib/permissions.ts exports isTokenForTenant, and requirePermission, requireOrganizationAccess, the self-action branches of POST /tenants/:tenantSlug/checkout-sessions and POST /tenants/:tenantSlug/accounts/:accountId/portal-sessions, and the plan-mapping list refuse with 403 a token whose protected-header tenant is not the route's tenantSlug, before any grant check. keep/spec/behavior/token-tenant.spec.ts reproduces it: at main an acme token got 200 or 201 on all seven globex route families, and now gets 403. Portcullis never forwards /tenants/B/... to keep (it calls keep only on /me/subscription and the Stripe webhook), so the exposure was any caller reaching keep's internal address directly; keep's own check is the guard. The rule is in design/stories/keep/007-permission-enforcement-middleware.md.
