---
id: T-0425
type: task
nature: improvement
title: State the token-tenant rule in herald's and tower's permission design and TESTING.md
status: backlog
parent: S-0098
owner: bytepunx
created: 2026-12-07T01:37:22Z
updated: 2026-12-07T01:37:22Z
transitions: []
stream: S-0098
tags: [herald, tower, docs]
touches: [design/stories/herald/006-permission-enforcement-middleware.md, design/stories/tower/014-permission-enforcement-middleware.md, herald/TESTING.md, tower/TESTING.md]
after: [T-0423, T-0424]
---
# T-0425 State the token-tenant rule in herald's and tower's permission design and TESTING.md

## Work

Neither permission design states that a gate refuses a token for another tenant. Under `## Mechanism` in `design/stories/herald/006-permission-enforcement-middleware.md` and `design/stories/tower/014-permission-enforcement-middleware.md`, state the rule as built:

- a verified token whose `tenant` (ADR-0089) is not the route's `:tenantSlug` gets the generic 403
- which gates and inline checks make the comparison
- which routes are left out and why: the operator routes, the SPIFFE routes, and tower's tenant GET routes with no preHandler

Bump each document's `updated`. In `herald/TESTING.md` and `tower/TESTING.md`, name `spec/behavior/token-tenant.spec.ts` and what it covers, as `chronicle/TESTING.md` does for chronicle.

It waits for T-0423 and T-0424, so that the documents describe the gates as they were built.

## Done when

- [ ] both permission designs state the rule and the routes it leaves out
- [ ] both TESTING.md files name the token-tenant spec
- [ ] the markdown lint passes on the four files

## Notes

Drafted by planner-S-0098.
