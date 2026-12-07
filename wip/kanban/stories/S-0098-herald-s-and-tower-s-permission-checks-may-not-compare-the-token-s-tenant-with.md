---
id: S-0098
type: story
nature: improvement
title: Herald's and tower's permission checks may not compare the token's tenant with the route's tenantSlug
status: backlog
owner: alex
created: 2026-12-07T01:31:36Z
updated: 2026-12-07T01:31:36Z
transitions: []
tags: []
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
draft: true
---
# S-0098 Herald's and tower's permission checks may not compare the token's tenant with the route's tenantSlug

## Goal

S-0095 makes keep refuse a token issued for another tenant (ADR-0089's protected-header `tenant` against the route's `:tenantSlug`), as chronicle already does. Its planner read that `herald/src/lib/permissions.ts` and `tower/src/lib/permissions.ts` may lack the same comparison (TH-0166, unverified). Verify both, and where the comparison is missing, refuse such a token the same way.

## Acceptance criteria
- [ ] herald and tower each answer 403 to a verified token whose tenant is not the route's `:tenantSlug`, with a behavior spec per service, or the story records that a service already does, with the spec that shows it
- [ ] the herald and tower tiers pass

## Tasks

## Notes

Raised by the operator on TH-0166. Follows S-0095's helper where it fits.
