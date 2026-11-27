---
id: D-0070
title: A spec proves a removed route gone with Fastify's hasRoute as well as a 404, when the route itself answered 404 for a missing record
kind: decision
sources: [S-0026, T-0148]
topics: [keep, node, testing, code]
paths: [keep/spec/behavior/billing-reads.spec.ts]
date: 2026-11-27
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0070 A spec proves a removed route gone with Fastify's hasRoute as well as a 404, when the route itself answered 404 for a missing record

S-0026's T-0148 removed keep's `GET /tenants/{tenantSlug}/customer` under ADR-0114. Its narrative's Decisions: "the removed route is proved gone with `hasRoute` as well as a 404, because the old route also answered 404 when no tenant customer existed."

A 404 alone cannot tell a removed route from one that is still there but finds no record. `keep/spec/behavior/billing-reads.spec.ts` asserts both: the request answers 404, and `t.app.hasRoute({ method: 'GET', url: '/tenants/:tenantSlug/customer' })` is `false`.

A later story that removes a Fastify route that answers 404 for a missing record proves it gone the same way. The same task also rewrote a spec that read the route, `keep/spec/behavior/webhooks.spec.ts`, to check the store instead. So before you remove a route, search the specs for any that call it.

Source: S-0026 (`wip/archive/agents/S-0026.md` § Decisions), T-0148.
