---
id: T-0407
type: task
nature: remediation
title: "Reproduce I-0005: a behavior spec sends a token for one tenant to another tenant's keep routes"
status: done
parent: S-0095
owner: bytepunx
created: 2026-12-06T07:26:04Z
updated: 2026-12-07T02:03:45Z
transitions:
  - to: ready
    at: 2026-12-07T02:00:30Z
    by: agent-S-0095
  - to: in-progress
    at: 2026-12-07T02:00:30Z
    by: agent-S-0095
  - to: done
    at: 2026-12-07T02:03:45Z
    by: agent-S-0095
stream: S-0095
tags: [keep, test]
touches: [keep/spec/behavior/token-tenant.spec.ts]
usage:
  source: log
  seconds: 195
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 51
      output: 10466
      cache_read: 3378013
      cache_write: 66072
      cost: 1.3553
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

Run at main (keep's behavior tier, 7 failed, 334 passed): every cross-tenant case fails, an `acme` token getting a success on `globex`'s route. Each control on `acme`'s route passes.

| Case | `globex` route at main |
|------|------------------------|
| `requirePermission('billing:manage')`: `GET stripe-prices` | 200 |
| `requirePermission('billing:read')`: `GET subscriptions` | 200 |
| `requirePermission('applications:manage')`: `GET usage-credentials` | 200 |
| `requireOrganizationAccess`: `POST` organization `portal-sessions` | 201 |
| self-action: `POST` account `portal-sessions` | 201 |
| self-action: `POST checkout-sessions` | 201 |
| `billing:manage`: `GET plan-mappings` | 200 |

Portcullis does not forward `/tenants/B/...` to keep from tenant A's host. It calls keep on two fixed paths only: `GET /me/subscription` (`portcullis/crates/authstar-middleware/src/me.rs`) and `POST /_authstar/webhooks/stripe` (`portcullis/crates/authstar-middleware/src/webhooks.rs`), at the bundle's `keepUpstream`. Its general reverse proxy goes to each application's configured upstreams (`authstar-proxy/src/proxy/routing.rs`), not to keep. Web reaches keep's `/tenants/:tenantSlug/...` routes directly, with the slug from its verified session (`web/src/hooks.server.ts`). So the exposure is any caller that reaches keep's internal address with a valid token for another tenant, such as an application upstream pointed at keep or anything in the cluster: keep's own check is the only guard.
