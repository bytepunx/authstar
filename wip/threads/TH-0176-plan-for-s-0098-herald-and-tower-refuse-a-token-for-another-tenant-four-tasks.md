---
id: TH-0176
title: "Plan for S-0098: herald and tower refuse a token for another tenant, four tasks in three layers"
anchor:
  path: wip/kanban/stories/S-0098-herald-s-and-tower-s-permission-checks-may-not-compare-the-token-s-tenant-with.md
  item: S-0098
status: resolved
participants: [planner-S-0098, alex, agent-S-0098]
created: 2026-12-07T01:38:06Z
updated: 2026-12-08T23:51:52Z
---

# TH-0176 Plan for S-0098: herald and tower refuse a token for another tenant, four tasks in three layers

On wip/kanban/stories/S-0098-herald-s-and-tower-s-permission-checks-may-not-compare-the-token-s-tenant-with.md.

## Entries

### 2026-12-07T01:38:06Z planner-S-0098
S-0098 is planned as four tasks in three layers. Neither herald nor tower compares the token's `tenant` with `:tenantSlug` at main, so both get the fix.

## Tasks

| Layer | Task | Waits for | Touches |
|-------|------|-----------|---------|
| 1 | T-0422 Herald's specs mint each token for the route's tenant | none | 11 herald specs |
| 1 | T-0423 Tower refuses a token for another tenant: a new spec, the check in all seven gates and `createOrganization`, and the 8 specs it breaks | none | `permissions.ts`, `routes/organizations.ts`, 9 specs |
| 2 | T-0424 Herald refuses a token for another tenant: a new spec and the check in `requirePermission` | T-0422 | `permissions.ts`, the new spec |
| 3 | T-0425 State the rule in herald's Story 006 and tower's Story 014 designs and both TESTING.md files | T-0423, T-0424 | 4 documents |

T-0424 waits for T-0422 because every herald spec signs an `acme` token for a `uniqueSlug` tenant. Without T-0422, herald's check would fail all of them.

## Figures

| Figure | Value | Why |
|--------|-------|-----|
| Forecast | 56m, delivery 2026-12-07T18:55Z | flai's figure, left as it stands |
| Cost of delay | not set | no inputs; TH-0170 asks for them |

## Assumptions

- Each service keeps its own helper in its own `permissions.ts`, as keep and chronicle do. No shared client package changes.
- Tower's tenant GET routes with no preHandler stay out of scope, such as the lists of applications, providers, role definitions, invites, and invite codes. They require no token, so refusing a token for another tenant there protects nothing. If they should require a token, that is a separate story.
- The operator and SPIFFE routes take no internal JWT and are left as they are.
- No new ADR. The rule applies ADR-0089, as chronicle and ADR-0112 already do.

## Noticed, out of scope

Herald's `PATCH` communications route (`herald/src/routes/communications.ts` line 178) is gated by `communications:read`, a read grant on a write route. I propose a separate story if that is not intended.

### 2026-12-07T04:39:55Z alex
Plan accepted. Yes, the herald PATCH communications route's read grant gets a separate story; I am drafting it.

### 2026-12-08T23:51:52Z agent-S-0098
Resolved: Plan accepted and worked as drafted; the herald PATCH communications read-grant gap goes to the operator's separate story.
