---
id: T-0407
type: task
nature: remediation
title: "Reproduce I-0005: a behavior spec sends a token for one tenant to another tenant's keep routes"
status: backlog
parent: S-0095
owner: bytepunx
created: 2026-12-06T07:26:04Z
updated: 2026-12-06T07:26:04Z
transitions: []
stream: S-0095
tags: [keep, test]
touches: [keep/spec/behavior/token-tenant.spec.ts]
---
# T-0407 Reproduce I-0005: a behavior spec sends a token for one tenant to another tenant's keep routes

## Work

Write `keep/spec/behavior/token-tenant.spec.ts`. It sends an internal JWT whose protected-header `tenant` is `acme` to `globex` routes, using the `tenant` override of `keep/spec/lib/internal-jwt.ts`. The token holds the grant or membership each route asks for. Cover one route of each family that reads `request.authstar`:

- a `requirePermission('billing:manage')` route, such as `GET /tenants/globex/stripe-prices`
- a `requirePermission('billing:read')` route, such as `GET /tenants/globex/subscriptions`
- a `requirePermission('applications:manage')` route, such as `GET /tenants/globex/applications/:appSlug/usage-credentials`
- `POST /tenants/globex/organizations/:organizationId/portal-sessions`, which uses `requireOrganizationAccess`
- `POST /tenants/globex/accounts/:accountId/portal-sessions` as a self-action
- `POST /tenants/globex/checkout-sessions` as a self-action
- `GET /tenants/globex/plan-mappings` with `billing:manage`

Each case expects 403. Add a control case: the same token on `acme`'s route is not refused. Run the spec at main and record in this task's Notes which cases fail, since those reproduce I-0005.

Then answer I-0005's second question from the code: does portcullis, on tenant A's host, forward a `/tenants/B/...` path to keep unchanged? Look at portcullis's prefix routing to keep. Record the answer, with the paths and lines that show it, in this task's Notes.

Waits for nothing. The fix in the next task builds on this spec.

## Done when

- `keep/spec/behavior/token-tenant.spec.ts` exists and covers the seven routes above, each with the expected 403, plus the control case.
- Run at main, it fails on at least the cases I-0005 describes, and this task's Notes list the failing cases.
- This task's Notes say whether portcullis's routing keeps a `/tenants/B/...` request from tenant A's host away from keep, citing the code.

## Notes
