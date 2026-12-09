---
id: S-0098
type: story
nature: improvement
title: Herald's and tower's permission checks may not compare the token's tenant with the route's tenantSlug
status: done
owner: alex
created: 2026-12-07T01:31:36Z
updated: 2026-12-09T00:05:32Z
transitions:
  - to: ready
    at: 2026-12-07T22:15:43Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-08T23:38:09Z
    by: agent-S-0098
  - to: review
    at: 2026-12-08T23:57:39Z
    by: agent-S-0098
  - to: done
    at: 2026-12-09T00:05:32Z
    by: bytepunx
tags: [herald, tower]
topics: [authorization]
touches: [herald/src/lib/permissions.ts, herald/spec/behavior/token-tenant.spec.ts, herald/spec/behavior/communication-types.spec.ts, herald/spec/behavior/communications.spec.ts, herald/spec/behavior/opt-outs.spec.ts, herald/spec/behavior/sending-config.spec.ts, herald/spec/behavior/suppressions.spec.ts, herald/spec/behavior/templates.spec.ts, herald/spec/behavior/unsubscribe.spec.ts, herald/spec/e2e/comms-ingestion-and-delivery.spec.ts, herald/spec/e2e/template-versioning-flow.spec.ts, herald/spec/e2e/unsubscribe-and-suppression-flow.spec.ts, herald/spec/integration/herald.integration.spec.ts, herald/TESTING.md, tower/src/lib/permissions.ts, tower/src/routes/organizations.ts, tower/spec/behavior/token-tenant.spec.ts, tower/spec/behavior/accounts.spec.ts, tower/spec/behavior/accounts-management.spec.ts, tower/spec/behavior/activity.spec.ts, tower/spec/behavior/applications.spec.ts, tower/spec/behavior/invite-codes.spec.ts, tower/spec/behavior/invites.spec.ts, tower/spec/behavior/providers.spec.ts, tower/spec/behavior/role-definitions.spec.ts, tower/TESTING.md, design/stories/herald/006-permission-enforcement-middleware.md, design/stories/tower/014-permission-enforcement-middleware.md, tower/spec/behavior/tenants.spec.ts, tower/spec/behavior/adopt-tenant.spec.ts, tower/spec/integration/tenants.integration.spec.ts, tower/spec/integration/provisioning.integration.spec.ts]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1180
  priced_by: harness
  turns:
    - day: 2026-12-08
      ceremony: 6
      test_runs: 4
      work: 47
  models:
    - model: claude-opus-5-5
      input: 258
      output: 53010
      cache_read: 17698419
      cache_write: 294067
      cost: 6.5675
  strategic:
    - kind: planner
      seconds: 2
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 3
          output: 274
          cache_read: 193263
          cache_write: 1457
          cost: 0.0558
    - kind: orchestrator
      seconds: 93
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 63
          output: 526
          cache_read: 1998071
          cache_write: 312487
          cost: 2.4754
cost_of_delay:
  inputs:
    penalty_per_week: 500
    time_lost_per_cycle: 2m
    by: alex
    at: 2026-12-07T04:39:54Z
  value: 505
  by: agent
  at: 2026-12-07T04:40:00Z
forecast:
  duration: 56m
  delivery: 2026-12-09T08:47:00Z
  basis: "Its own forecast of 56m; 1st in the pull order with an in-progress limit of 2, behind S-0094."
  by: flai
  at: 2026-12-08T23:38:05Z
finalized:
  by: alex
  at: 2026-12-07T04:40:16Z
---
# S-0098 Herald's and tower's permission checks may not compare the token's tenant with the route's tenantSlug

## Goal

S-0095 makes keep refuse a token issued for another tenant (ADR-0089's protected-header `tenant` against the route's `:tenantSlug`), as chronicle already does. Its planner read that `herald/src/lib/permissions.ts` and `tower/src/lib/permissions.ts` may lack the same comparison (TH-0166, unverified). Verify both, and where the comparison is missing, refuse such a token the same way.

## Acceptance criteria
- [x] herald and tower each answer 403 to a verified token whose tenant is not the route's `:tenantSlug`, with a behavior spec per service, or the story records that a service already does, with the spec that shows it
- [x] the herald and tower tiers pass

## Tasks
- T-0422 Herald's specs mint each internal JWT for the tenant of the route they call
- T-0423 Tower refuses a verified token whose tenant is not the route's tenantSlug
- T-0424 Herald refuses a verified token whose tenant is not the route's tenantSlug
- T-0425 State the token-tenant rule in herald's and tower's permission design and TESTING.md

## Notes

Raised by the operator on TH-0166. Follows S-0095's helper where it fits.

### Planning

Verified at main (b3f9b12a): neither service makes the comparison.

- Herald's one gate, `requirePermission`, guards all 20 of its tenant routes, and no handler reads `request.authstar` itself.
- Tower has seven gates in `permissions.ts`, and `createOrganization` in `routes/organizations.ts` checks `request.authstar` inline.
- The verified claims already carry `tenant` (`clients/typescript/core/src/types.ts`), so no client change is needed.
- Each service keeps its own `permissions.ts`, as keep and chronicle do, so the helper goes there and not into a shared package.

Out of scope:

- Tower's tenant GET routes with no preHandler, such as the lists of applications, providers, role definitions, invites, and invite codes. They require no token at all, so refusing a token for another tenant there protects nothing.
- The operator routes and the SPIFFE routes. They take no internal JWT.

Touches, and where each came from:

| Touch | Source | Why |
|-------|--------|-----|
| `herald/src/lib/permissions.ts`, `tower/src/lib/permissions.ts` | design (goal) | the gates gain the comparison |
| `tower/src/routes/organizations.ts` | layout | `createOrganization` checks `request.authstar` inline |
| `herald/spec/behavior/token-tenant.spec.ts`, `tower/spec/behavior/token-tenant.spec.ts` | criteria | a behavior spec per service |
| `herald/spec/behavior/` communication-types, communications, opt-outs, sending-config, suppressions, templates, and unsubscribe specs; `herald/spec/e2e/` comms-ingestion-and-delivery, template-versioning-flow, and unsubscribe-and-suppression-flow; `herald/spec/integration/herald.integration.spec.ts` | layout | they sign `acme` tokens for `uniqueSlug` tenants, so each call would get 403 |
| `tower/spec/behavior/` accounts, accounts-management, activity, applications, invite-codes, invites, providers, and role-definitions specs | layout | they call non-`acme` slugs with an `acme` token |
| `design/stories/herald/006-permission-enforcement-middleware.md`, `design/stories/tower/014-permission-enforcement-middleware.md` | design (ADR-0089 links them) | each service's permission design states the rule |
| `herald/TESTING.md`, `tower/TESTING.md` | layout | `chronicle/TESTING.md` documents its spec the same way |

`flai touches suggest` named `tower/src/lib/build-app.ts` and `tower/spec/behavior/organizations.spec.ts` as co-changes. Both are left out. Build-app already wires the verified claims. The organizations spec signs `acme` tokens for `acme` routes only. No folder touch.

No `after`. S-0095 changes keep alone, and this story reads none of its output: each service keeps its own helper.

Forecast: 56m, flai's figure, left as it stands. The 28 touches inflate the size, since most are mechanical spec edits. That roughly offsets the time to run herald's e2e and integration tiers, which T-0422 changes. Delivery is flai's.

Cost of delay: not set yet. S-0098 has no inputs and no epic, so `flai cod` cannot work out a value. TH-0170 asks the operator for the inputs.
