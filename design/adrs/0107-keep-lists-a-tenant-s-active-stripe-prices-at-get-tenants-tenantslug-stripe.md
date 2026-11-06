---
id: ADR-0107
title: "Keep lists a tenant's active Stripe prices at GET /tenants/{tenantSlug}/stripe-prices, read with the tenant's own key"
status: accepted
date: 2026-11-06
supersedes: []
superseded_by: []
refines: [ADR-0041]
---

# ADR-0107 Keep lists a tenant's active Stripe prices at GET /tenants/{tenantSlug}/stripe-prices, read with the tenant's own key

## Context

[ADR-0046](0046-tenant-owned-stripe-configuration.md) says web's plan-mapping editor should let a tenant admin pick from a live list of the tenant's own Stripe prices rather than paste a price ID. Web cannot call Stripe itself: only keep holds the tenant's Stripe secret key, in its own signet bundle ([ADR-0052](0052-keep-herald-own-signet-access.md)), and [ADR-0041](0041-keep-api-surface.md)'s route inventory has no route that lists prices.

## Decision

Keep serves `GET /tenants/{tenantSlug}/stripe-prices`, a read-only route that lists the tenant's active Stripe prices, read with the tenant's own secret key.

| Aspect | Rule |
|--------|------|
| Permission | `billing:manage`, the same gate as plan-mapping writes |
| Stripe call | `prices.list` with `active: true` and the product expanded, following every page |
| Filter | a price is listed only when it is active and its product is active and not deleted |
| Caching | none: every call reads Stripe, so a price created a moment ago is listed |

The response is `200` with a JSON array, one entry per price:

| Field | Type | Meaning |
|-------|------|---------|
| `id` | string | the Stripe price ID, as a plan mapping's `stripePriceId` takes it |
| `productName` | string | the name of the price's product |
| `unitAmount` | integer or null | the amount in the currency's smallest unit; null for a price with no fixed amount |
| `currency` | string | the three-letter currency code, lower case |
| `interval` | `day`, `week`, `month`, `year`, or null | the recurring interval; null for a one-off price |

Failures:

| Status | When |
|--------|------|
| `403` | the caller lacks `billing:manage` |
| `409` | the tenant has no Stripe configuration (`{ "error": "tenant has no stripe configuration" }`, as the checkout route answers) |
| `502` | Stripe refuses the key or cannot be reached; logged once at the route with the tenant slug and the error, never the key |

The key is never logged or returned.

## Consequences

- Web's plan-mapping form can offer the tenant's prices as choices. Pasting an ID stays possible for a price the list does not show, such as one whose product is archived.
- Each listing costs one or more Stripe API calls against the tenant's own rate limit. A plan-mapping form is opened rarely, so no cache is added.
- Keep's `StripeClient` gains a call to list active prices, and its fake gains seedable listings for behavior tests.

## Alternatives considered

- Web calls Stripe directly with the tenant's key: lost because web never holds tenant Stripe secrets.
- Keep caches the price list and refreshes it from webhooks: lost because no caller needs it, and a stale list would hide a price just created.
- List inactive prices too, flagged: lost because a plan mapping on an inactive price cannot be checked out.
