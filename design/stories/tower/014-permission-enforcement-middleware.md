---
title: "Story 014: Permission Enforcement Middleware"
updated: 2026-12-08
status: draft
---
# Story 014 — Permission Enforcement Middleware

**Epic:** Authorization
**Repo:** tower
**Status:** Draft
**New — every prior tower story assumes this exists and none of them specify it.** Per
[ADR 0017](../../adrs/0017-account-identity-and-role-model.md),
[ADR 0018](../../adrs/0018-trial-roles-and-keep-boundary.md),
[ADR 0030](../../adrs/0030-tower-api-surface.md),
[ADR 0051](../../adrs/0051-web-applications-and-identity-access-screens.md),
[ADR 0070](../../adrs/0070-self-service-identity-linking.md),
[ADR 0086](../../adrs/0086-jwks-endpoint-for-internal-jwt-verification.md),
[ADR 0087](../../adrs/0087-jwks-response-includes-pem-alongside-jwk-point.md),
[ADR 0089](../../adrs/0089-internal-jwt-carries-its-own-tenant-hint.md).
**Depends on:** [Story 002](002-claims-enrichment-endpoint.md)'s `permissions` field on the
internal JWT (only real as of `bytepunx/authstar-portcullis` commit `a16ffad` — every route
story written before that landed assumed the claim would eventually exist, not that it already
did).

---

## The gap this closes

Every tenant-scoped route story in this repo (004 through 013) opens its write/sensitive-read
routes with a line like "Gated by `billing:manage`" or "Gated by `applications:manage`" — but
none of them specify the actual mechanism that check runs through. As of this writing, `jose`
is a listed dependency and is never imported anywhere in `src/` — there is no code path that
reads an internal JWT at all, let alone checks a permission on it. Every tenant-scoped route in
this repo is currently reachable with no authorization check whatsoever. This story is that
missing mechanism, written once, for every route to share.

This is deliberately separate from the **operator** bearer-token check ([Story 013](013-operator-api.md),
`isOperatorRequest`) — that's a different, already-real mechanism (one shared installation
secret, no per-tenant key, no `permissions` claim involved). This story covers only the
tenant-scoped tree, where `permissions` is the actual authorization boundary (ADR 0030:
*"authorization is the `permissions` claims on the internal JWT portcullis forwards"*).

---

## Mechanism

- [ ] A Fastify `preHandler`, parameterized by the grant it requires (e.g.
      `requirePermission('billing:manage')`), applied per-route — not a blanket
      all-routes-behind-one-check, since different routes need different grants and a few
      (health checks, `/enrich`, `/identities/resolve` — already SPIFFE-mTLS-only) need none at
      all.
- [ ] Extracts the internal JWT from `Authorization: Bearer` and verifies it with
      `@bytepunx/authstar-fastify` (published to npm, see Notes) rather than hand-rolling
      verification a second time in this repo. Portcullis attaches this header on every
      proxied, authenticated request (Story
      010); a request reaching tower with no such header, or one that fails verification, is
      treated identically to a missing grant — a 403, not a 401, matching this design's existing
      posture of not distinguishing "no session" from "wrong permission" this deep in the stack.
- [ ] `enrichmentStatus: "degraded"` tokens are treated as carrying **no** permissions,
      regardless of what the token's `permissions` array actually contains (portcullis never
      fabricates grants for a degraded token, but this middleware must not trust an empty array
      as "correctly checked and denied" either — the same posture `web`'s own
      `verifyInternalJwt` already implements, ported here rather than reinvented).
- [ ] `requirePermission(grant)` passes if `claims.permissions.includes(grant)`, **or** if the
      route is one of the narrow self-action exemptions ADR 0070 names (any tenant-scoped
      account route where the URL's `{accountId}` equals the caller's own resolved `accountId`)
      — implemented as an explicit allowlist of (route, method) pairs the exemption applies to,
      not a blanket "any self-action skips the check," per
      [ADR 0030](../../adrs/0030-tower-api-surface.md)'s own correction that
      `roles`/`permissions` grant-or-revoke actions on one's own account are **never**
      self-action-exempt even though most other self-reads are.
- [ ] Failure is a `403` with a generic body (no detail on which grant was required) — matching
      `Deny`'s own posture elsewhere in this design (Story 010: reason is server-side-log-only).

### Tenant rule

A token signed for one tenant verifies on any route, because tower picks the key from the
tenant the token's own protected header names
([ADR 0089](../../adrs/0089-internal-jwt-carries-its-own-tenant-hint.md)). So every gate also
checks the tenant:

- A verified token whose `tenant` is not the route's `:tenantSlug` gets the generic
  `403 {error: 'forbidden'}`, before any grant, membership, or self check.
- The seven gates in `src/lib/permissions.ts` read the claims through `claimsForRoute`, which
  calls the exported `isTokenForTenant(claims, tenantSlug)`: `requirePermission`,
  `requireSelfOrPermission`, `requireOrganizationManager`, `requireOrganizationMember`,
  `requireSelfOrOrganizationManager`, `requireAppRole`, and `requireSelf`.
- `createOrganization` in `src/routes/organizations.ts` decides access inline, with no gate, and
  calls `isTokenForTenant` itself.

Left out, and why:

- The operator routes (`requireOperatorAuth`, `requireOperatorActor`) take the operator bearer
  token, not an internal JWT.
- `/enrich`, `/identities/resolve`, and `/verify-api-key` are SPIFFE-mTLS-only and take no
  internal JWT.
- Tenant creation, `POST /tenants` and `PATCH /tenants/:tenantSlug/domain`, takes the operator
  token or self-service provisioning, not an internal JWT.
- The tenant GET routes with no `preHandler`, such as `GET /tenants/:tenantSlug` and the lists of
  applications, providers, role definitions, invites, and invite codes, require no token at all.
  Refusing a token for another tenant there protects nothing.

Herald, keep, and chronicle make the same check (S-0098, S-0095).

---

## Tenant resolution for JWKS — resolved by ADR 0089, was open when this story was first written

**How does a request reaching tower even know which tenant's JWKS to verify against?** Was an
open question, flagged here rather than silently assumed, until
[ADR 0089](../../adrs/0089-internal-jwt-carries-its-own-tenant-hint.md) settled it: the
internal JWT's own header carries a `tenant` field, set by portcullis at sign time (it already
knows the tenant, having resolved it from `Host`). `@bytepunx/authstar-core`'s
`perTenantJwksKeyProvider` reads it and constructs
`https://admin.<tenant-slug>.<baseDomain>/.well-known/jwks.json` — no forwarded header, no new
trust channel. This story's `preHandler` should use that key provider directly; nothing further
to resolve here.

---

## Route → permission mapping

Pulled directly from the canonical catalog [ADR 0051](../../adrs/0051-web-applications-and-identity-access-screens.md)
consolidated, and from each route's own story — not reinvented here:

| Route family | Grant | Story |
|---|---|---|
| Applications CRUD | `applications:manage` | [004](004-applications-and-providers.md) |
| Providers CRUD | `providers:manage` | [004](004-applications-and-providers.md) |
| Accounts list/detail/status | `accounts:manage` | [005](005-accounts-roles-and-permissions.md) |
| Role grants | `roles:manage` | [005](005-accounts-roles-and-permissions.md) |
| Permission grants | `permissions:manage` | [005](005-accounts-roles-and-permissions.md) |
| Role definitions CRUD | `roles:manage` | [006](006-role-definitions.md) |
| Invite issuance | `invite:send` | [007](007-invites-and-invite-codes.md) |
| Invite-code issuance | `invite:code:issue` | [007](007-invites-and-invite-codes.md) |
| Contact read | `contacts:read` | [008](008-contacts-erasure-and-export.md) |
| Contact erasure | `contacts:erase` | [008](008-contacts-erasure-and-export.md) |
| Contact export | `contacts:export` | [008](008-contacts-erasure-and-export.md) |
| Erasure-requests list | `erasure-requests:read` | [008](008-contacts-erasure-and-export.md) |
| Activity feed | `activity:read` | [010](010-activity-feed.md) |
| Tenant settings edit | `tenant:manage` | [011](011-tenant-management-and-key-rotation.md) |

`/me/*` (Story 009) and `/enrich`/`/identities/resolve` (Stories 002/003) are deliberately
**not** in this table — the former authorizes by "is this the caller's own record," the latter
by SPIFFE mTLS alone, neither by a `permissions` grant.

---

## Not Covered Here

- The operator bearer-token mechanism ([Story 013](013-operator-api.md)) — already real,
  unrelated to this story.
- Tenant resolution for JWKS — resolved by ADR 0089, see above, not re-derived here.
- `keep` and `herald` need the identical mechanism applied to their own routes — covered by
  their own stories ([keep Story 007](../keep/007-permission-enforcement-middleware.md),
  [herald Story 006](../herald/006-permission-enforcement-middleware.md)), not repeated here.

## Notes

- `@bytepunx/authstar-core`/`@bytepunx/authstar-fastify` (from `bytepunx/authstar-clients`) are
  published to npm (mirroring the `@bytepunx/signet-client` publish-on-release-please-merge flow
  already established) — the once-real npm-publish prerequisite this story was blocked on is
  resolved; tower's own `src/lib/permissions.ts`/`build-app.ts` now depend on the published
  package directly.
