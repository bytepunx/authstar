---
id: ADR-0112
title: "Any signed-in caller of a tenant may list its active plan mappings; every other plan-mapping read and write still needs billing:manage"
status: accepted
date: 2026-11-09
supersedes: []
superseded_by: []
refines: [ADR-0041, ADR-0065]
---

# ADR-0112 Any signed-in caller of a tenant may list its active plan mappings; every other plan-mapping read and write still needs billing:manage

## Context

ADR-0065 has the hosted `/_authstar/upgrade` page list the tenant's active plan mappings from keep's `GET /tenants/{tenantSlug}/plan-mappings`, but does not say who may read that route. ADR-0041 gated every plan-mapping route behind `billing:manage`. So a plain account on the upgrade page could not see the plans it may buy, although `POST /tenants/{tenantSlug}/checkout-sessions` already lets an account check out for its own `account` scope without `billing:manage`.

## Decision

`GET /tenants/{tenantSlug}/plan-mappings?status=active` answers any caller whose internal JWT is `enrichmentStatus: "ok"` and whose tenant (the token's protected-header `tenant`, ADR-0089) is the route's `tenantSlug`. Without `billing:manage`, the same caller gets 403 for `status=retired`, `status=all`, no status filter, and another tenant's slug. Every other plan-mapping route (`GET` by id, `POST`, `PATCH`, `DELETE`) still requires `billing:manage`, unchanged.

The relaxed read compares the token's tenant with the route's. The `billing:manage` path is left as it was.

## Consequences

- The upgrade page lists plans, with `name`, `unitAmount`, `currency`, and `interval`, for any signed-in user of the tenant.
- An active mapping's `grantedRoles`, `seatLimit`, `meter`, and API-key limits become visible to every account of the tenant, since the route returns whole mappings. These describe what a plan sells, which a buyer may see.
- A degraded token cannot list plans. It cannot check out either, because it carries no `accountId`.

## Alternatives considered

- **Keep the list behind `billing:manage`.** Then only billing managers could use the self-service upgrade page, which defeats its purpose.
- **A separate public `/plans` route returning only display fields.** This hides the grant details, but adds a second route and response shape to keep for one caller. Deferred until a need to hide those fields appears.
- **Let web call keep with a service credential.** Web holds none, and this would add a new auth mechanism, which ADR-0065 rules out.
