---
title: "Story 010: Internal JWT Generation for Upstream Services"
updated: 2026-08-03
status: draft
---
# Story 010 — Internal JWT Generation for Upstream Services

**Epic:** Session Management
**Repo:** portcullis
**Status:** Draft
**Adapted from:** `ref-design` Story 010 per [ADR 0001](../../adrs/0001-claims-enrichment-via-tower.md),
[ADR 0002](../../adrs/0002-multi-tenant-architecture-and-key-management.md),
[ADR 0003](../../adrs/0003-enrichment-outcome-response-contract.md),
[ADR 0017](../../adrs/0017-account-identity-and-role-model.md),
[ADR 0018](../../adrs/0018-trial-roles-and-keep-boundary.md),
[ADR 0027](../../adrs/0027-portcullis-computed-identity-hash.md),
[ADR 0043](../../adrs/0043-application-reported-usage-metering.md),
[ADR 0058](../../adrs/0058-analytics-event-shape-corrections.md).

---

## Summary

When a request is authenticated, portcullis calls tower's claims enricher, then — depending on
the outcome — signs a fresh, short-lived internal JWT (or rejects the request outright) and
forwards it as `Authorization: Bearer` to the upstream. The two-token model from `ref-design`
(long-lived session cookie, 60-second internal token, independent lifetimes) is unchanged; what
changes is everything that now determines the internal token's contents.

---

## Acceptance Criteria

### Keys

- [ ] Each tenant has its own ES256 **internal-token** signing keypair, distinct from its
      session keypair (Story 008) — per ADR 0002. Arrives as a signet secret named
      `tenant-<slug>-internal-key`.
- [ ] The internal token's JWT header carries a `kid`, same rotation model as the session
      token — but its overlap window can be much shorter, since a 60-second-lived token doesn't
      need the old key to remain valid for days the way a 7-day session cookie's key does.

### Enrichment call and the three-way outcome

- [ ] After successful session JWT verification (Story 009), portcullis calls tower's
      `POST /enrich` ([tower Story 002](../tower/002-claims-enrichment-endpoint.md)) with
      `{ tenant, idp, identityHash, email, application }` (ADR 0001, ADR 0017, ADR 0027 —
      `tenant`/`application` are the already-resolved tenant/application slugs; `identityHash`
      is always a single string here, never the candidate array Story 006's login-time call
      uses) and receives one of three outcomes:

  | Outcome | Behavior |
  |---|---|
  | `Allow({ accountId, grantedRoles, trialRoles, trialExpiresAt, usage })` | Sign the internal token. `enrichment_status: "ok"`. Forward. Unconditional — same on exempt and protected routes. |
  | `Deny{status, reason}` | **No internal token is generated.** On a **protected** route, the request is rejected immediately with `status`; `reason` is logged, never returned to the client (ADR 0003). Not forwarded upstream. On an **exempt** route, the request is instead forwarded with no `Authorization` header — identical to an anonymous request to that route (ADR 0015) — it is not rejected. |
  | `Unreachable(err)` | Fail-open: sign the internal token with **only** the bare identity claims (`sub`, `idp`, `identityHash`) — no role/entitlement claims fabricated — and `enrichment_status: "degraded"`. Forward. Unconditional — same on exempt and protected routes. Fail-closed, **protected** route: reject (5xx), not forwarded. Fail-closed, **exempt** route: forward with no `Authorization` header, not rejected (ADR 0015). |

- [ ] **`sub`, `idp`, and `identityHash` are baseline identity claims present on every issued
      internal token, `Allow` or `degraded` alike** — `Allow` layers `accountId`/roles/etc. on
      top of them, it doesn't replace them. Worth stating explicitly: this is what lets tower
      compare a request's own `identityHash` claim against a target in the body/path (e.g. "am I
      being asked to unlink the identity I'm currently authenticated with," ADR 0070) without
      needing a separate mechanism to carry that fact.

- [ ] **The `Allow` outcome's `roles` claim on the internal token is portcullis's own merge, not
      a value tower computed** (ADR 0018): `roles = grantedRoles + (trialRoles if
      now < trialExpiresAt else [])`, both already filtered to the resolved application's scope
      by tower. This is the only place expiry is evaluated — a trivial, local timestamp
      comparison, no network call. Tower's response carries `grantedRoles`/`trialRoles`/
      `trialExpiresAt` as plain current-state fields; it never evaluates expiry itself.
- [ ] **`usage` (ADR 0043) is attached to the internal token unchanged — no merge logic
      needed**, unlike `roles` above. Tower's response already carries current
      `periodUsage`/`periodLimit` per meter, filtered to the resolved application; portcullis
      just passes it through. Applications must treat `usage` as advisory (necessarily one
      keep→tower round trip stale), never as an authoritative real-time cap — authstar performs
      no enforcement against it.
- [ ] `enrichment_status` (`"ok"` or `"degraded"`) is always present on a forwarded internal
      token — this is what lets an upstream application distinguish "tower said this user has
      no extra claims" from "tower was unreachable and we don't actually know" (ADR 0003).
      Applications must not treat `degraded` claims as authoritative.
- [ ] **No `isNewAccount` field exists on this call's response, and none is expected here.**
      Ordinary per-request enrichment (this story, tower's `/enrich`) never creates an account —
      only login-time resolution does (Story 006, tower's separate `/identities/resolve`,
      [tower Story 003](../tower/003-identity-resolution-at-login.md)) — see that story for the
      `isNewAccount`/`analytics.auth.signup-completed` handling (ADR 0058). This note exists
      specifically because an earlier draft of this story described `isNewAccount` as arriving
      from this call; it doesn't, and can't, by construction.
- [ ] `exp` is set to 60 seconds from signing time, independent of the session token's
      `expiresIn` — unchanged from `ref-design`.
- [ ] The internal token is never set as a cookie and never sent to the browser — unchanged.
- [ ] Generated per-request; never cached or reused — unchanged.
- [ ] If no valid session cookie was found (unauthenticated request on an exempt route), no
      `Authorization` header is added and no enrichment call is made — unchanged from
      `ref-design`; enrichment only runs for requests that already have a verified session.

---

## Header Added to Upstream Request

```http
Authorization: Bearer eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## Notes

- The internal token's identity is the one upstream applications should trust — not the session
  cookie's `sub` — since tower resolves the canonical account from `identityHash` and returns
  it as part of the `Allow` outcome's claims (ADR 0001, ADR 0027). Tower never sees the raw
  provider subject identifier this hash was derived from.
- Session and internal tokens now use separate keypairs per tenant (ADR 0002), superseding
  `ref-design`'s note that this was "a potential future hardening measure, out of scope" — it's
  in scope from the start here.
- Upstream services that forward the internal token to other internal services should not reuse
  it — unchanged guidance from `ref-design`.
