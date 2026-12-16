---
id: ADR-0122
title: "communications:manage gates herald's communication retry"
status: accepted
date: 2026-12-16
supersedes: []
superseded_by: []
refines: [ADR-0051]
---

# ADR-0122 communications:manage gates herald's communication retry

## Context

[ADR-0034](0034-herald-api-surface.md) gives herald `PATCH /tenants/{tenantSlug}/communications/{id}` with the body `{ status: "pending" }`, a manual retry ([ADR-0033](0033-herald-send-worker-and-retry.md)). It names no grant for it. [ADR-0051](0051-web-applications-and-identity-access-screens.md)'s consolidated catalog, the closed vocabulary tower issues, lists `communications:read` alone for communications. So herald gated the retry with `communications:read`, and its comment flagged the gap rather than invent a grant.

A token holding only the read grant can therefore send a communication again (TH-0176). The retry is a write with an outside effect: it renders the payload and dispatches it through the tenant's sending provider. `web` already gates its Communications section on `communications:manage`, a grant tower never issued.

## Decision

`communications:manage`, tenant scope, gates herald's `PATCH /tenants/{tenantSlug}/communications/{id}`, the retry, and extends ADR-0051's catalog with one row.

| Grant | Introduced by | Scope shape |
|---|---|---|
| `communications:manage` | ADR-0122 | `tenant`: herald's manual retry; distinct from `communications:read`, as `billing:manage` is from `billing:read` |

- `communications:read` keeps herald's communication GET routes, the list, the record, and its render, and nothing else.
- Tower adds `communications:manage` to its permission catalog and to the grants the first admin of a new tenant gets. steward's copy of those grants lists it too.
- Admins provisioned before the change get no backfill. An account holding `permissions:manage` grants it to whoever needs it (TH-0177).

## Consequences

- A token holding only `communications:read` gets herald's 403 from the retry.
- `web`'s Communications section, gated on `communications:manage`, now shows for an admin tower granted it.
- An existing tenant's admins cannot retry a communication until someone grants them `communications:manage`.
- ADR-0051's table stays as accepted; this ADR is where the row lives, and a reader of the catalog reads both.

## Alternatives considered

- Keep `communications:read` and record it as intended: a read grant that causes a send breaks the read and manage split the catalog follows elsewhere.
- Gate the retry with an existing write grant such as `communication-types:manage` or `sending-config:manage`: each governs configuration, not a single send, and would widen what that grant means.
- Backfill the grant to existing admins: it writes grants nobody asked for into every tenant; the operator chose no backfill on TH-0177.
