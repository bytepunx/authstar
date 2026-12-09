---
id: T-0424
type: task
nature: improvement
title: Herald refuses a verified token whose tenant is not the route's tenantSlug
status: done
parent: S-0098
owner: bytepunx
created: 2026-12-07T01:37:15Z
updated: 2026-12-08T23:49:55Z
transitions:
  - to: ready
    at: 2026-12-08T23:48:01Z
    by: agent-S-0098
  - to: in-progress
    at: 2026-12-08T23:48:01Z
    by: agent-S-0098
  - to: done
    at: 2026-12-08T23:49:55Z
    by: agent-S-0098
stream: S-0098
tags: [herald]
touches: [herald/src/lib/permissions.ts, herald/spec/behavior/token-tenant.spec.ts]
after: [T-0422]
usage:
  source: log
  seconds: 114
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 23
      output: 4691
      cache_read: 1566238
      cache_write: 26024
      cost: 0.5812
---
# T-0424 Herald refuses a verified token whose tenant is not the route's tenantSlug

## Work

Herald's one gate, `requirePermission` in `herald/src/lib/permissions.ts`, guards all 20 of its `/tenants/:tenantSlug/...` routes, and no handler reads `request.authstar` itself. The gate does not compare the verified claims' `tenant`, from ADR-0089's protected header, with the route's `:tenantSlug`.

1. Write `herald/spec/behavior/token-tenant.spec.ts`. It sends a token for one tenant, holding the right grant, to another tenant's route in each route family: communication types, communications, opt-outs, sending config, suppressions, and templates. It expects 403 for each, and a token for the route's tenant still passes. Run it and see it fail.
2. Have `requirePermission` refuse with herald's generic `403 {error: 'forbidden'}` when the claims' `tenant` is not the `tenantSlug` param. Follow chronicle's `requirePermission` in `chronicle/src/lib/auth.ts` and S-0095's keep helper where it fits. `/unsubscribe` and `/operator/rotate-keys` do not use the gate and stay as they are.

It waits for T-0422: until herald's specs send a token for each route's tenant, this check fails every one of them.

## Done when

- [ ] `herald/spec/behavior/token-tenant.spec.ts` shows a 403 for a token for another tenant in each route family, and a pass for a token for the route's tenant
- [ ] the herald tiers pass

## Notes

Drafted by planner-S-0098.
