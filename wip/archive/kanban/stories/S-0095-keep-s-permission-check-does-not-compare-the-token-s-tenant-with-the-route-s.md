---
id: S-0095
type: story
nature: improvement
title: Keep's permission check does not compare the token's tenant with the route's tenantSlug
status: done
owner: bytepunx
created: 2026-12-05T23:51:14Z
updated: 2026-12-07T04:40:40Z
transitions:
  - to: ready
    at: 2026-12-07T01:32:51Z
    by: alex
  - to: in-progress
    at: 2026-12-07T02:00:10Z
    by: agent-S-0095
  - to: review
    at: 2026-12-07T02:44:45Z
    by: agent-S-0095
  - to: done
    at: 2026-12-07T04:40:40Z
    by: alex
tags: [keep]
topics: [authorization]
touches: [keep/src/lib/permissions.ts, keep/src/routes/plan-mappings.ts, keep/src/routes/checkout-sessions.ts, keep/src/routes/portal-sessions.ts, keep/spec/behavior/token-tenant.spec.ts, keep/spec/behavior/billing-reads.spec.ts, keep/spec/behavior/coupons.spec.ts, keep/spec/behavior/plan-mappings.spec.ts, keep/spec/behavior/plan-mappings-role-backfill-wiring.spec.ts, design/stories/keep/007-permission-enforcement-middleware.md, design/issues/I-0005-keep-s-permission-check-does-not-compare-the-token-s-tenant-with-the-route-s.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 2685
  priced_by: harness
  empty_wakes: 1
  turns:
    - day: 2026-12-07
      ceremony: 2
      empty_wakes: 1
      hand_edits: 1
      work: 39
  models:
    - model: claude-opus-5-5
      input: 174
      output: 35952
      cache_read: 11604006
      cache_write: 226969
      cost: 4.6558
  strategic:
    - kind: planner
      seconds: 112
      estimated: true
      models:
        - model: claude-haiku-5-5
          input: 2
          output: 8
          cache_read: 129361
          cache_write: 3962
          cost: 0.0072
        - model: claude-opus-5-5
          input: 215
          output: 15988
          cache_read: 11460363
          cache_write: 176833
          cost: 5.6334
    - kind: orchestrator
      seconds: 58
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 36
          output: 198
          cache_read: 1486929
          cache_write: 165515
          cost: 1.7722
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
  delivery: 2026-12-07T09:37:00Z
  basis: "Its own forecast of 40m; 1st in the pull order with an in-progress limit of 2, behind S-0083 and S-0087."
  by: flai
  at: 2026-12-07T01:39:59Z
finalized:
  by: alex
  at: 2026-12-07T01:32:50Z
---
# S-0095 Keep's permission check does not compare the token's tenant with the route's tenantSlug

## Goal

This story remediates [I-0005](../../../design/issues/I-0005-keep-s-permission-check-does-not-compare-the-token-s-tenant-with-the-route-s.md), "Keep's permission check does not compare the token's tenant with the route's tenantSlug". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0005 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0005 is closed with `flai issue close I-0005 --reason` saying what fixed it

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

`keep/src/lib/build-app.ts` and `keep/spec/lib/internal-jwt.ts` co-change with `permissions.ts` but are left out: the verified claims already carry `tenant` (`plan-mappings.ts` reads `claims.tenant`), and the spec helper already takes a `tenant` override. On the replan, `flai touches suggest` lists nothing more the fix changes: `webhooks.ts`, `trials.ts`, and the usage route read no internal JWT, and herald's and tower's permission designs belong to S-0098. No folder touch.

No `after`: the story reads no other open story's output. S-0098, the operator's follow-up from TH-0166 for herald and tower, may reuse this story's helper. That is S-0098's concern, not an `after` here.

Forecast: flai answers 26m: 111 s per unit of size over 12 done improvement stories on claude-opus-5-5, times size 14 (2 criteria, 12 touches). The 40m adjustment stands. The 14m added is for I-0005's second question, whether portcullis forwards `/tenants/B/...` from tenant A's host. Answering it means reading portcullis's routing, which no touch counts. Delivery is flai's, worked from the 40m: 2026-12-07T09:32Z, 1st in the pull order behind S-0083 and S-0087 in progress, now that the cost of delay has risen.

Cost of delay: value 505.00 USD a week, as `flai cod` works it out from the operator's inputs. The operator added `penalty_per_week` 500 USD on TH-0166 for the cross-tenant exposure. `time_lost_per_cycle` 2m at 150 USD an hour over one 168h cycle a week adds 5.00 USD. The value stands as the inputs give it.
