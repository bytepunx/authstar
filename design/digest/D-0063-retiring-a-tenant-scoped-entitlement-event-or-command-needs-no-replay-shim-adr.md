---
id: D-0063
title: "Retiring a tenant-scoped entitlement event or command needs no replay shim: ADR-0109 records no tenant-scoped records outside the integration harness, so S-0014 removed tower's seat-limit-set reducer outright"
kind: decision
sources: [S-0014]
topics: [billing, tower, keep, code]
paths: [tower/src/actors/tenant_actor.ts, tower/src/lib/entitlement-consumer.ts, design/adrs/0109-entitlement-scopes-are-accounts-and-organizations-the-tenant-scope-is-retired.md]
date: 2026-11-21
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0063 Retiring a tenant-scoped entitlement event or command needs no replay shim: ADR-0109 records no tenant-scoped records outside the integration harness, so S-0014 removed tower's seat-limit-set reducer outright

S-0014 retired the tenant entitlement scope in tower. Its narrative's Decisions: "The tenant actor's `seat-limit-set` reducer is removed outright, with no replay shim: ADR-0109 records that no tenant-scoped records exist outside the integration harness."

ADR-0109 § Decision says existing `{tenant}`-scoped records "are reported by a one-off `keep` script and left untouched; none exist outside the integration harness today." S-0014 read that as leave to drop the reducer, the `tenant.set-seat-limit` command, and the consumer's tenant branch of `seat-limit-changed` with no code to replay old events. ADR-0109 does not itself say whether a reducer for a retired event stays.

A later story that removes another tenant-scoped event or field, such as keep's usage-updated event (S-0026), can make the same choice on the same ground, while ADR-0109's premise holds. A story that finds tenant-scoped records outside the harness should ask the operator before removing a reducer.

Source: S-0014 (`wip/archive/agents/S-0014.md` § Decisions), ADR-0109.
