---
title: "Story 007: Permission Enforcement Middleware"
updated: 2026-12-07
status: draft
---
# Story 007 — Permission Enforcement Middleware

**Epic:** Authorization
**Repo:** keep
**Status:** Draft
**New — every prior keep story assumes this exists and none of them specify it.** Per
[ADR 0041](../../adrs/0041-keep-api-surface.md),
[ADR 0046](../../adrs/0046-tenant-owned-stripe-configuration.md),
[ADR 0051](../../adrs/0051-web-applications-and-identity-access-screens.md),
[ADR 0060](../../adrs/0060-activity-feed-and-revenue-summary.md),
[ADR 0089](../../adrs/0089-internal-jwt-carries-its-own-tenant-hint.md).
**Depends on:** [tower Story 014](../tower/014-permission-enforcement-middleware.md) — same
mechanism, not re-derived here.

---

## The gap this closes

Every one of keep's own stories (003 through 006) opens its write and several of its read
routes with "gated by `billing:manage`"/`billing:read`/`activity:read`/`applications:manage` —
but `jose` is a listed dependency never imported anywhere in `src/`, and no route in this repo
currently checks anything. Unlike tower, keep's own `TESTING.md` doesn't even name this as a
known, deliberately-deferred gap — worth fixing alongside the code, not just the code.

---

## Mechanism

Identical to [tower Story 014](../tower/014-permission-enforcement-middleware.md)'s — same
`@bytepunx/authstar-fastify`-backed `preHandler`, same treatment of `enrichmentStatus:
"degraded"` as no-permissions, same generic-403-on-failure posture. Not re-specified here beyond
one keep-specific point:

- [ ] Keep has no self-service self-action exemption equivalent to ADR 0070's (that's a tower
      concept, tied to tower's own account/identity model) — every keep route in the table below
      requires its grant unconditionally, no self-action carve-out.

## Tenant rule

Keep verifies the internal JWT with the key of the tenant its own protected header names
([ADR 0089](../../adrs/0089-internal-jwt-carries-its-own-tenant-hint.md)), so a token minted for
tenant A verifies on any route. Portcullis never forwards a `/tenants/{tenantSlug}/...` path to
keep, but anything that reaches keep's internal address can send one, so keep checks the tenant
itself ([I-0005](../../issues/I-0005-keep-s-permission-check-does-not-compare-the-token-s-tenant-with-the-route-s.md)).

- [x] Keep refuses with its generic 403 `{ error: 'forbidden' }` a token whose protected-header
      `tenant` is not the route's `:tenantSlug`, before any grant, membership, or self-action
      check. One helper, `isTokenForTenant` in `keep/src/lib/permissions.ts`, decides it. It is
      the check chronicle's `requirePermission` makes (`chronicle/src/lib/auth.ts`).

It covers every `/tenants/:tenantSlug/...` route that reads the internal JWT:

- every route gated by `requirePermission` or `requireOrganizationAccess`
- the self-action branches of `POST /tenants/:tenantSlug/checkout-sessions` and
  `POST /tenants/:tenantSlug/accounts/:accountId/portal-sessions`
- the plan-mapping list, for `billing:manage` and the active-only read of
  [ADR 0112](../../adrs/0112-any-signed-in-caller-of-a-tenant-may-list-its-active-plan-mappings-every-other.md) alike

Two routes are left out, because neither reads `request.authstar` to authorize the caller:

| Route | Authenticated by |
|---|---|
| `POST /tenants/:tenantSlug/usage-records` | its two ingress paths, portcullis's application context and the batched usage credential ([005](../keep/005-usage-records-and-credentials.md), ADR 0079), neither a tenant admin's token |
| `POST /_authstar/webhooks/stripe` | Stripe's signature, with the tenant from portcullis's header (ADR 0095) |

`GET /me/subscription` has no `:tenantSlug`: it reads the token's own tenant.

`keep/spec/behavior/token-tenant.spec.ts` sends a token for one tenant to each route family
under another tenant and expects 403.

## Route → permission mapping

| Route family | Grant | Story |
|---|---|---|
| Stripe config read/write | `billing:manage` | [003](../keep/003-plan-mappings-checkout-and-billing-reads.md) (ADR 0052) |
| Plan-mappings CRUD | `billing:manage` | [003](../keep/003-plan-mappings-checkout-and-billing-reads.md) |
| Checkout-session creation | `billing:manage` | [003](../keep/003-plan-mappings-checkout-and-billing-reads.md) |
| Customer/subscriptions/refunds/disputes read | `billing:read` | [003](../keep/003-plan-mappings-checkout-and-billing-reads.md) |
| Revenue summary | `billing:read` | [003](../keep/003-plan-mappings-checkout-and-billing-reads.md) (ADR 0060, deliberately distinct from `billing:manage`) |
| Trials/coupons CRUD | `billing:manage` | [004](../keep/004-trials-and-coupons.md) |
| Usage-records read | `billing:manage` | [005](../keep/005-usage-records-and-credentials.md) |
| Usage-credentials issue/list/revoke | `applications:manage` | [005](../keep/005-usage-records-and-credentials.md) (**not** `billing:manage` — 005's own text: "not a billing permission, since this is squarely application-level operational config," ADR 0079; this row previously (incorrectly) grouped it with the usage-records row above, a bug caught implementing this story, not a deliberate correction of 005) |
| Activity feed | `activity:read` | [006](../keep/006-self-service-config-and-activity.md) |

`GET /me/subscription` (Story 006) is deliberately **not** in this table — same reasoning as
tower's `/me/*`, authorized by "is this the caller's own account," not a `permissions` grant.
The Stripe webhook receiver is also excluded — it's authenticated by Stripe's own signature
scheme, not by anything on the internal JWT.

## Notes

- `@bytepunx/authstar-fastify` is published to npm (same resolution as tower Story 014's
  identical prerequisite) — keep's own `src/lib/permissions.ts`/`build-app.ts` depend on the
  published package directly.
