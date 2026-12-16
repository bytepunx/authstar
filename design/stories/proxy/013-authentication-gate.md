---
title: "Story 013: Authentication Gate (Pre-Handler)"
updated: 2026-08-01
status: draft
---
# Story 013 — Authentication Gate (Pre-Handler)

**Epic:** Reverse Proxy
**Repo:** portcullis
**Status:** Draft
**Adapted from:** `ref-design` Story 013 — substantially expanded per
[ADR 0001](../../adrs/0001-claims-enrichment-via-tower.md),
[ADR 0002](../../adrs/0002-multi-tenant-architecture-and-key-management.md),
[ADR 0003](../../adrs/0003-enrichment-outcome-response-contract.md),
[ADR 0014](../../adrs/0014-single-bundle-prefixed-tenant-keys.md),
[ADR 0015](../../adrs/0015-exempt-routes-never-blocked.md),
[ADR 0016](../../adrs/0016-application-layer-and-sso-scope.md),
[ADR 0062](../../adrs/0062-tenant-status-enforcement-and-reactivation.md).

---

## Summary

Every request passes through an authentication gate before being proxied. The gate resolves the
application (and its owning tenant), verifies the session, calls tower's claims enricher, and
decides whether to forward the request (with or without auth headers), redirect to login, or
reject it. This is the single enforcement point for all authentication and authorization
policy.

---

## Decision Flow

```text
Incoming Request
      │
      ▼
Resolve tenant from Host header, check status (ADR 0062)
      │
   No match / suspended               Match, active
      │                                │
      ▼                                ▼
404 (no tenant) / 503 (suspended —  Resolve application from Host header
applies to every application under  within the tenant (Story 001's
this tenant, including _admin)      `tenants.<slug>.applications` map
                                     — ADR 0016)
                                       │
                                    No match                          Match
                                       │                                │
                                       ▼                                ▼
                          404 (no application for this host)  JWT cookie present and valid
                                                                for the resolved tenant? (Story 009)
                                       │
                                    Yes│                              No│
                                       ▼                                ▼
                          Call tower's claims enricher          Is route exempt for
                          (Story 010)                           this application? (Story 003)
                                       │                                │
                        ┌──────────────┼──────────────┐             Yes│    No│
                        ▼              ▼               ▼                ▼      ▼
                     Allow      Unreachable          Deny            Forward  Is browser?
                        │        │        │             │            (no auth  (Story 014)
                        ▼    fail-open fail-closed  Is route exempt?  header)     │
                  Sign internal │        │           │        │                Yes│    No│
                  token, "ok".  ▼        ▼        Yes│     No │                   ▼      ▼
                  Forward.  Sign token  Is route     ▼        ▼                 Save    Return
                            "degraded"  exempt?   Forward  Reject: tower's     return   401 JSON
                            Forward.    │    │    (no auth  status, reason     URL,     (Story 015)
                                     Yes│ No │     header)  logged not         redirect
                                        ▼    ▼    (ADR 0015) exposed          to login
                                    Forward Reject           (Story 015)      (Story 007)
                                    (no auth (503)
                                    header)  (Story 015)
                                    (ADR 0015)
```

Route exemption can only ever turn a would-be rejection into a pass-through (forwarded, no
`Authorization` header) — it never turns a pass-through into a rejection, and the enrichment
call itself always runs when a valid session exists, exempt or not (ADR 0015).

---

## Acceptance Criteria

- [ ] **Tenant resolution and status check run first, before application resolution, before
      any other step** (ADR 0062). A `Host` matching no tenant at all is `404`. A tenant whose
      `status` is `suspended` rejects the request with a clear, generic `503` — this applies
      uniformly to **every** application under that tenant, including `_admin` itself, which is
      exactly why this check must precede application resolution rather than being handled
      per-application.
- [ ] Application resolution runs only after the tenant is confirmed `active`. A `Host` matching
      no application's `hosts` list within that tenant is rejected (`404`) before touching JWT
      verification, exemption, or enrichment.
- [ ] The gate runs as middleware applied to every route handler before proxying.
- [ ] A request with a **valid session JWT** for the resolved tenant always triggers the claims
      enrichment call and its three-way outcome — regardless of whether the route is exempt.
      - `Allow` → sign the internal token (`enrichment_status: "ok"`, Story 010), forward with
        `Authorization` header (Story 011). **Unconditional — same on exempt and protected
        routes.**
      - `Unreachable`, fail-open → sign the internal token carrying only bare identity claims
        and `enrichment_status: "degraded"`, forward. **Unconditional — same on exempt and
        protected routes.**
      - `Deny`, or `Unreachable` under fail-closed → on a **protected** route, reject
        immediately (tower's specified status for `Deny`, `503` for fail-closed
        `Unreachable`); the reason/error is logged, never returned to the client (ADR 0003,
        Story 015); not forwarded. On an **exempt** route, the request is **not** rejected — it
        is forwarded without an `Authorization` header, identical to how an anonymous request
        to that route is handled (ADR 0015).
- [ ] A request **without** a valid session JWT on an **exempt route** proceeds without an
      `Authorization` header — no enrichment call is made (there's no session to enrich).
- [ ] A request **without** a valid session JWT on a **protected route** triggers the
      unauthenticated handling logic: browser → save return URL + redirect (Story 007); API
      client → `401` JSON (Story 015), per the browser/API detection in Story 014.
- [ ] The gate is the only place authentication and authorization decisions are made — no
      per-route auth logic elsewhere.
- [ ] No response the gate returns for a `Deny` or fail-closed `Unreachable` outcome is ever
      produced for a request to an exempt route (ADR 0015) — outright rejection is reserved for
      protected routes only.

---

## Notes

- "Valid JWT" means verified per Story 009 (correct signature against the resolved tenant's
  key — shared across all of that tenant's applications, per ADR 0016 — correct
  issuer/audience, not expired). The gate does not differentiate between an absent cookie and
  an invalid/expired one — both are "no valid JWT," unchanged from `ref-design`.
- Exempt routes are public-facing by definition — an anonymous visitor is always let through.
  A visitor carrying a *denied* session must never end up worse off than that anonymous
  visitor purely for having once authenticated; ADR 0015 exists specifically to prevent that.
  The enrichment call still runs on exempt routes (so a valid, allowed session can still
  opportunistically attach identity for the upstream to use), but its outcome can only add
  identity to the forwarded request, never take the request away.
