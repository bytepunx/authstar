---
id: S-0095
type: story
nature: improvement
title: Keep's permission check does not compare the token's tenant with the route's tenantSlug
status: ready
owner: bytepunx
created: 2026-12-05T23:51:14Z
updated: 2026-12-07T01:35:03Z
transitions:
  - to: ready
    at: 2026-12-07T01:32:51Z
    by: alex
tags: [keep]
topics: [authorization]
touches: [keep/src/lib/permissions.ts, keep/src/routes/plan-mappings.ts, keep/src/routes/checkout-sessions.ts, keep/src/routes/portal-sessions.ts, keep/spec/behavior/token-tenant.spec.ts, keep/spec/behavior/billing-reads.spec.ts, keep/spec/behavior/coupons.spec.ts, keep/spec/behavior/plan-mappings.spec.ts, keep/spec/behavior/plan-mappings-role-backfill-wiring.spec.ts, keep/spec/behavior/stripe-prices.spec.ts, design/stories/keep/007-permission-enforcement-middleware.md, design/issues/I-0005-keep-s-permission-check-does-not-compare-the-token-s-tenant-with-the-route-s.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: sum
  seconds: 0
  models: []
  strategic:
    - kind: planner
      seconds: 11
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 15
          output: 1880
          cache_read: 774134
          cache_write: 11783
          cost: 0.3968
    - kind: orchestrator
      seconds: 16
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 9
          output: 56
          cache_read: 352070
          cache_write: 48775
          cost: 0.4288
cost_of_delay:
  inputs:
    penalty_per_week: 500
    time_lost_per_cycle: 2m
    by: agent
    at: 2026-12-07T01:34:47Z
  value: 505
  by: agent
  at: 2026-12-07T01:34:56Z
forecast:
  duration: 40m
  delivery: 2026-12-07T14:32:00Z
  basis: "Its own forecast of 40m; 9th in the pull order with an in-progress limit of 2, behind S-0083, S-0087, S-0088, S-0090, S-0091, S-0079, S-0089, S-0092, S-0093 and S-0094."
  by: flai
  at: 2026-12-07T01:35:03Z
finalized:
  by: alex
  at: 2026-12-07T01:32:50Z
---
# S-0095 Keep's permission check does not compare the token's tenant with the route's tenantSlug

## Goal

This story remediates [I-0005](../../../design/issues/I-0005-keep-s-permission-check-does-not-compare-the-token-s-tenant-with-the-route-s.md), "Keep's permission check does not compare the token's tenant with the route's tenantSlug". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0005 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0005 is closed with `flai issue close I-0005 --reason` saying what fixed it

## Tasks
- T-0407 Reproduce I-0005: a behavior spec sends a token for one tenant to another tenant's keep routes
- T-0408 Keep refuses a token whose tenant is not the route's tenantSlug, on every route that reads it
- T-0409 State keep's tenant rule in its permission design and close I-0005

## Notes

Cost of delay inputs set by flai from I-0005. time_lost_per_cycle 2m: 10m per occurrence × 1 occurrence ÷ 4.2 cycles of 168h (first reported 2026-11-06T17:53:30Z, 29.2 days before this story).

### Planning

Proposed solution, from I-0005's instance and the code at main: keep refuses, with 403, a verified internal JWT whose protected-header `tenant` (ADR-0089) is not the route's `:tenantSlug`, on every `/tenants/:tenantSlug/...` route that reads `request.authstar`. This is the check chronicle already makes in `chronicle/src/lib/auth.ts` `requirePermission`, and the one ADR-0112 already states for the active plan-mapping list. In keep it goes into `requirePermission` and `requireOrganizationAccess` in `keep/src/lib/permissions.ts`, as one exported helper, and into the three handlers that decide access inline: the self-action branches of `POST /tenants/:tenantSlug/checkout-sessions` and `POST /tenants/:tenantSlug/accounts/:accountId/portal-sessions`, and the `billing:manage` branch of `canListPlanMappings`. `POST /tenants/:tenantSlug/usage-records` carries no internal JWT and is left as it is; the webhook route takes its tenant from portcullis's header and is out of scope.

Touches, and where each came from:

| Touch | Source | Why |
|-------|--------|-----|
| `keep/src/lib/permissions.ts` | design (I-0005) | `requirePermission` and `requireOrganizationAccess` gain the tenant comparison |
| `keep/src/routes/checkout-sessions.ts` | co-change, layout | self-action branch decides access inline |
| `keep/src/routes/portal-sessions.ts` | layout | the account portal route decides access inline |
| `keep/src/routes/plan-mappings.ts` | layout | `canListPlanMappings` lets `billing:manage` list any tenant |
| `keep/spec/behavior/token-tenant.spec.ts` | criteria | new spec reproducing I-0005 across the route families |
| `keep/spec/behavior/billing-reads.spec.ts`, `coupons.spec.ts`, `plan-mappings.spec.ts`, `plan-mappings-role-backfill-wiring.spec.ts`, `stripe-prices.spec.ts` | layout | they call `/tenants/other/`, `/tenants/globex/`, or `/tenants/other-tenant/` and may send an `acme` token there, so their expectations can change from 404 to 403 |
| `design/stories/keep/007-permission-enforcement-middleware.md` | design | keep's permission middleware spec states the rule |
| `design/issues/I-0005-…` | criteria | `flai issue close I-0005` writes it |

`keep/src/lib/build-app.ts` and `keep/spec/lib/internal-jwt.ts` co-change with `permissions.ts` but are left out: the verified claims already carry `tenant` (`plan-mappings.ts` reads `claims.tenant`), and the spec helper already takes a `tenant` override. No folder touch.

No `after`: the story reads no other open story's output.

Forecast: flai answered 26m: 107 s per unit of size over 11 done improvement stories on claude-opus-5-5, times size 14 (2 criteria, 12 touches). Adjusted to 40m. The 14m added is for I-0005's second question, whether portcullis forwards `/tenants/B/...` from tenant A's host. Answering it means reading portcullis's routing, which no touch counts. Delivery is flai's 2026-12-06T18:59Z, 15th in the pull order with an in-progress limit of 2, moved by the same 14m to 19:13Z.

Cost of delay: value 5.00 USD a week, as `flai cod` worked it out from the operator's one input, `time_lost_per_cycle` 2m (150 USD an hour, one 168h cycle a week). It stands as the inputs give it. The inputs carry no `penalty_per_week` for the exposure I-0005 describes, a cross-tenant `billing:manage` acceptance; that input is the operator's, and the plan's thread asks about it.
