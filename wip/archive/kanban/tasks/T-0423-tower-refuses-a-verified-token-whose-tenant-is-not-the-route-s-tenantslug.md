---
id: T-0423
type: task
nature: improvement
title: Tower refuses a verified token whose tenant is not the route's tenantSlug
status: done
parent: S-0098
owner: bytepunx
created: 2026-12-07T01:37:09Z
updated: 2026-12-08T23:47:57Z
transitions:
  - to: ready
    at: 2026-12-08T23:38:30Z
    by: agent-S-0098
  - to: in-progress
    at: 2026-12-08T23:38:30Z
    by: agent-S-0098
  - to: done
    at: 2026-12-08T23:47:57Z
    by: agent-S-0098
stream: S-0098
tags: [tower]
touches: [tower/src/lib/permissions.ts, tower/src/routes/organizations.ts, tower/spec/behavior/token-tenant.spec.ts, tower/spec/behavior/accounts.spec.ts, tower/spec/behavior/accounts-management.spec.ts, tower/spec/behavior/activity.spec.ts, tower/spec/behavior/applications.spec.ts, tower/spec/behavior/invite-codes.spec.ts, tower/spec/behavior/invites.spec.ts, tower/spec/behavior/providers.spec.ts, tower/spec/behavior/role-definitions.spec.ts, tower/spec/behavior/tenants.spec.ts, tower/spec/behavior/adopt-tenant.spec.ts, tower/spec/integration/tenants.integration.spec.ts, tower/spec/integration/provisioning.integration.spec.ts]
usage:
  source: log
  seconds: 567
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 94
      output: 19378
      cache_read: 6469827
      cache_write: 107499
      cost: 2.4008
---
# T-0423 Tower refuses a verified token whose tenant is not the route's tenantSlug

## Work

None of tower's gates in `tower/src/lib/permissions.ts` compares the verified claims' `tenant`, from ADR-0089's protected header, with the route's `:tenantSlug`. The gates are `requirePermission`, `requireSelfOrPermission`, `requireOrganizationManager`, `requireOrganizationMember`, `requireSelfOrOrganizationManager`, `requireAppRole`, and `requireSelf`.

1. Write `tower/spec/behavior/token-tenant.spec.ts`. It sends a token for one tenant, holding the right grant, to another tenant's routes, one per gate, and to `POST /tenants/:tenantSlug/organizations`, which checks `request.authstar` inline in `createOrganization`. It expects 403 for each. Run it and see it fail.
2. Add one exported helper that answers whether the claims' `tenant` is the request's `tenantSlug` param. Follow chronicle's `requirePermission` in `chronicle/src/lib/auth.ts` and S-0095's keep helper where it fits. Have every gate above refuse with tower's generic `403 {error: 'forbidden'}` when it is false, and call it from `createOrganization` in `tower/src/routes/organizations.ts`. The operator routes (`requireOperatorAuth`, `requireOperatorActor`) and the SPIFFE routes do not use these gates and stay as they are. The tenant GET routes with no preHandler stay out too, as the story's Notes say.
3. Fix the specs the check breaks:
   - A spec that calls `nonexistent`, `other`, `invitelist-1`, `roledeflist-1`, or another non-`acme` slug with an `acme` token sends a token for that slug where the case is about something else, such as a 404 for an unknown tenant or a list filter.
   - A case that is about another tenant expects 403 where it expected 404 or 201: `accounts.spec.ts` 51–59, `accounts-management.spec.ts` 128–131, `applications.spec.ts` 150–161, and `invite-codes.spec.ts` 82–87.

This task waits for nothing: tower's files share no path with herald's tasks.

## Done when

- [ ] `tower/spec/behavior/token-tenant.spec.ts` shows a 403 for a token for another tenant at each gate and at organization creation, and a token for the route's tenant still passes
- [ ] the tower tiers pass

## Notes

Drafted by planner-S-0098. The spec files come from a search for non-`acme` `/tenants/` slugs under `tower/spec/behavior`. The specs that call operator routes, such as `admin-console`, `adopt-tenant`, and `provisioning`, send no internal JWT and are left out.
