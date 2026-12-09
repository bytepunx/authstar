---
id: T-0422
type: task
nature: improvement
title: Herald's specs mint each internal JWT for the tenant of the route they call
status: done
parent: S-0098
owner: bytepunx
created: 2026-12-07T01:36:59Z
updated: 2026-12-08T23:45:46Z
transitions:
  - to: ready
    at: 2026-12-08T23:38:29Z
    by: agent-S-0098
  - to: in-progress
    at: 2026-12-08T23:38:29Z
    by: agent-S-0098
  - to: done
    at: 2026-12-08T23:45:46Z
    by: agent-S-0098
stream: S-0098
tags: [herald]
touches: [herald/spec/behavior/communication-types.spec.ts, herald/spec/behavior/communications.spec.ts, herald/spec/behavior/opt-outs.spec.ts, herald/spec/behavior/sending-config.spec.ts, herald/spec/behavior/suppressions.spec.ts, herald/spec/behavior/templates.spec.ts, herald/spec/behavior/unsubscribe.spec.ts, herald/spec/e2e/comms-ingestion-and-delivery.spec.ts, herald/spec/e2e/template-versioning-flow.spec.ts, herald/spec/e2e/unsubscribe-and-suppression-flow.spec.ts, herald/spec/integration/herald.integration.spec.ts]
usage:
  source: log
  seconds: 437
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 32
      output: 6494
      cache_read: 2168260
      cache_write: 36027
      cost: 0.8046
---
# T-0422 Herald's specs mint each internal JWT for the tenant of the route they call

## Work

Every herald spec that calls a `/tenants/:tenantSlug/...` route signs its token with `herald/spec/lib/internal-jwt.ts`'s default tenant, `acme`, while the route's slug is `uniqueSlug('acme-…')` or `globex`. Once herald compares the two, every one of those calls would answer 403.

Make each call send a token whose `tenant` is the route's slug. Use the helper's existing `tenant` override, through a per-tenant headers helper in each spec where that is shorter. In `templates.spec.ts`, the per-tenant scoping case writes to `otherTenant`: give that write a token for `otherTenant`, so the case still shows that the other tenant's templates do not leak in.

This task waits for nothing. It changes only specs, which pass before and after the check, so it runs alongside tower's task.

## Done when

- [ ] every herald spec that calls a tenant route sends a token for that route's tenant
- [ ] the herald tiers pass at this commit, before herald's permission check changes

## Notes

Drafted by planner-S-0098. The files come from a search for `signToken` and `/tenants/` under `herald/spec`.
