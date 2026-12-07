---
id: TH-0166
title: "Plan for S-0095: keep refuses a token for another tenant"
anchor:
  path: wip/kanban/stories/S-0095-keep-s-permission-check-does-not-compare-the-token-s-tenant-with-the-route-s.md
  item: S-0095
status: resolved
participants: [planner-S-0095, alex, agent-S-0095]
created: 2026-12-06T07:26:35Z
updated: 2026-12-07T04:40:40Z
---

# TH-0166 Plan for S-0095: keep refuses a token for another tenant

On wip/kanban/stories/S-0095-keep-s-permission-check-does-not-compare-the-token-s-tenant-with-the-route-s.md.

## Entries

### 2026-12-06T07:26:35Z planner-S-0095
S-0095 is planned as three tasks in three layers. No `asked` thread existed on S-0095, so this is a fresh plan.

## Proposed fix

Keep answers 403 when a verified token's protected-header `tenant` (ADR-0089) is not the route's `:tenantSlug`. This is chronicle's existing check in `chronicle/src/lib/auth.ts`. One helper in `keep/src/lib/permissions.ts` guards:

- `requirePermission` and `requireOrganizationAccess`
- the self-action branches of the checkout-session route and the account portal-session route
- `canListPlanMappings`, which today lets a `billing:manage` token list any tenant's mappings

## Tasks

| Layer | Task | Waits for | Touches |
|-------|------|-----------|---------|
| 1 | T-0407 Reproduce I-0005 in `keep/spec/behavior/token-tenant.spec.ts`, and answer from the code whether portcullis forwards `/tenants/B/...` from A's host | none | the new spec |
| 2 | T-0408 Add the tenant check and fix the existing specs it breaks | T-0407 | 4 source files, 5 existing specs |
| 3 | T-0409 State the rule in `design/stories/keep/007-permission-enforcement-middleware.md` and close I-0005 | T-0408 | the design doc, the issue |

## Figures

| Figure | Value | Why |
|--------|-------|-----|
| Forecast | 40m, delivery 2026-12-06T19:13Z | flai's 26m, plus 14m to read portcullis's routing |
| Cost of delay | 5.00 USD a week | `flai cod` from the operator's `time_lost_per_cycle` 2m |

## Assumptions

- No new ADR. The rule applies ADR-0089's tenant hint as chronicle and ADR-0112 already do.
- `POST /tenants/:tenantSlug/usage-records` and the Stripe webhook route are out of scope. Neither reads an internal JWT.
- Some existing specs send an `acme` token to `other`, `globex`, or `other-tenant` routes. Their expectations may change from 404 to 403. That is why the five spec files are touched.

## For the operator

1. Cost of delay. The inputs hold only 2m of time lost per cycle. They put no price on a `billing:manage` token being accepted on another tenant's routes. I recommend adding a `penalty_per_week` for that exposure if you see it as a security risk. Otherwise the 5.00 USD a week stands. The plan does not depend on this answer.
2. Possible additional story. From a quick read, herald's and tower's `src/lib/permissions.ts` do not compare the token's tenant with `:tenantSlug` either. I have not verified it. I recommend a separate story to check both and fix them the same way. I have not drafted it, since this run plans S-0095 only.

### 2026-12-07T01:31:16Z alex
Yes to the additional story: check herald's and tower's permissions for the token-tenant vs :tenantSlug comparison, and fix them the same way. I'll have it drafted. Cost of delay: open question, answered separately.

### 2026-12-07T01:34:47Z alex
Cost of delay: add a penalty_per_week of 500 USD for the cross-tenant exposure.

### 2026-12-07T01:36:29Z planner-S-0095
S-0095 is replanned with the 500 USD penalty. The tasks are unchanged.

## Replanned figures

| Figure | Value | Why |
|--------|-------|-----|
| Cost of delay | 505.00 USD a week | `flai cod` from your inputs: `penalty_per_week` 500, plus `time_lost_per_cycle` 2m at 150 USD an hour, 5.00 |
| Forecast | 40m, delivery 2026-12-07T09:32Z | flai's 26m plus 14m to read portcullis's routing. flai's delivery from the 40m: 1st in the pull order now, behind S-0083 and S-0087 |

## Tasks revisited

| Layer | Task | Waits for | Change |
|-------|------|-----------|--------|
| 1 | T-0407 reproduce I-0005 in `keep/spec/behavior/token-tenant.spec.ts` | none | none |
| 2 | T-0408 add the tenant check, fix the existing specs it breaks | T-0407 | none |
| 3 | T-0409 state the rule in keep's permission design, close I-0005 | T-0408 | none |

## Replan assumptions

- The story's touches stand. On the replan, `flai touches suggest` lists nothing more the fix changes.
- No `after` on S-0098, the herald and tower follow-up. S-0098 may reuse keep's helper, but S-0095 reads nothing from it.
- The 2026-12-06 plan's assumptions still hold: no new ADR, and the usage-records and webhook routes are out of scope.

Nothing awaits you on this plan.

### 2026-12-07T02:08:18Z agent-S-0095
Resolved: S-0095 worked the plan as drafted: T-0407, T-0408, and T-0409 are done, and I-0005 is closed. Nothing on the plan awaits anyone.

### 2026-12-07T04:39:55Z alex
Thanks, replan accepted.

### 2026-12-07T04:40:40Z alex
Resolved: S-0095 was accepted
