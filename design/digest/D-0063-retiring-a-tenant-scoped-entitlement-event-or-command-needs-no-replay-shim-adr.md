---
id: D-0063
title: "Retiring a tenant-scoped entitlement event or command needs no replay shim: ADR-0109 records no tenant-scoped records outside the integration harness, so S-0014 removed tower's seat-limit-set reducer outright"
kind: decision
sources: [S-0014, S-0026, T-0149]
topics: [billing, tower, keep, code]
paths: [tower/src/actors/tenant_actor.ts, tower/src/lib/entitlement-consumer.ts, design/adrs/0109-entitlement-scopes-are-accounts-and-organizations-the-tenant-scope-is-retired.md, keep/src/lib/scope.ts]
date: 2026-11-21
status: compacted
absorbed_by: ""
asked_again: []
cited: []
---

# D-0063 Retiring a tenant-scoped entitlement event or command needs no replay shim: ADR-0109 records no tenant-scoped records outside the integration harness, so S-0014 removed tower's seat-limit-set reducer outright
