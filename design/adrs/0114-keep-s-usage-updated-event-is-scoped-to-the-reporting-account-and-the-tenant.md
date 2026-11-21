---
id: ADR-0114
title: "Keep's usage-updated event is scoped to the reporting account, and the tenant customer read is retired"
status: accepted
date: 2026-11-21
supersedes: []
superseded_by: []
refines: [ADR-0041, ADR-0043, ADR-0109]
topics: [keep]
---

# ADR-0114 Keep's usage-updated event is scoped to the reporting account, and the tenant customer read is retired

## Context

[ADR-0043](0043-application-reported-usage-metering.md) gave `entitlement.usage-updated` the scope `{ account: '' } | { tenant: '' }`, and tower materialises the event into `account.usage`, which portcullis puts on that account's internal token. [ADR-0109](0109-entitlement-scopes-are-accounts-and-organizations-the-tenant-scope-is-retired.md) retired `{tenant}` from every `entitlement.*` event. Keep still publishes usage-updated with `scope: {tenant}`, typed apart as `UsageScope` in `keep/src/lib/entitlement-publisher.ts`. Its `periodUsage` is the sum of the `quantity` of every usage record for the tenant, application, and meter: every account's usage together, with no period boundary. I-0021 records the gap.

Every usage record already carries a required `accountId`, the account that reported it. A tenant-wide total on one account's token tells that account nothing about its own usage.

[ADR-0041](0041-keep-api-surface.md) lists `GET /tenants/{tenantSlug}/customer`, the tenant-scoped customer read. Since ADR-0109 no write path creates a `{tenant}` customer, so the route can only ever answer a record keep no longer writes. Web, steward, and portcullis do not call it.

## Decision

`entitlement.usage-updated` carries `scope: { account: accountId }`, the account that reported the usage record. The tenant scope is gone from the event.

- **periodUsage** is the sum of the `quantity` of every usage record for the tenant, application, meter, and that account. The window is unchanged: every record keep holds, with no period boundary yet. Only the set of records narrows, from the tenant's to the account's.
- **sequence** is taken per tenant and account scope, as every other `entitlement.*` event takes it.
- **Types**: keep's `UsageScope` type goes. The event takes `EntitlementScope`, `{ account } | { organization }`, and no `entitlement.*` event type admits `{tenant}`.
- **Customer read**: `GET /tenants/{tenantSlug}/customer` is removed. `GET /tenants/{tenantSlug}/accounts/{accountId}/customer` stays.
- **Report**: `keep/src/report-tenant-scope.ts` stays as ADR-0109's one-off report of records stored with `{tenant}` before it.

The operator chose per-account totals on TH-0054.

## Consequences

- An account's token carries its own usage on each meter, as ADR-0043 meant.
- Tower has no consumer for `entitlement.usage-updated` today, so tower needs no change. When one is built, it materialises the event into the account the scope names.
- A tenant-wide usage figure is not published. The admin list, `GET /tenants/{tenantSlug}/usage-records`, still answers every record of the tenant.
- Code: `keep/src/routes/usage.ts`, `keep/src/actors/usage_record_actor.ts` (`accountId` becomes searchable), `keep/src/lib/entitlement-publisher.ts`, `keep/src/lib/consequent-sequence-provider.ts`, `keep/src/routes/billing-reads.ts`. Design stories keep/001 and keep/005 show the new shapes. S-0026 carries it.

## Alternatives considered

- Stop publishing usage-updated until tower consumes it: no event would carry `{tenant}`, but the shape tower will consume would stay undecided, and ADR-0043's loop back onto the token would be cut.
- Keep the tenant-wide total and publish it once per reporting account: every account's token would show the tenant's usage as its own.
- Publish both a per-account and a tenant-wide event: the tenant-wide one needs a scope ADR-0109 retired, and no consumer asks for it.
