---
id: S-0102
type: story
nature: remediation
title: "Herald's PATCH communications route is gated by communications:read, so a read grant can change a communication"
status: backlog
owner: alex
created: 2026-12-07T04:40:05Z
updated: 2026-12-16T02:24:09Z
transitions: []
tags: [herald]
topics: [authorization]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: sum
  seconds: 0
  models: []
  strategic:
    - kind: planner
      seconds: 62695
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 677
          output: 36169
          cache_read: 39723229
          cache_write: 348990
          cost: 13.3364
    - kind: orchestrator
      seconds: 29
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 23
          output: 163
          cache_read: 706540
          cache_write: 122655
          cost: 0.8911
cost_of_delay:
  inputs:
    penalty_per_week: 200
    by: bytepunx
    at: 2026-12-16T02:24:09Z
finalized:
  by: bytepunx
  at: 2026-12-07T20:02:06Z
---
# S-0102 Herald's PATCH communications route is gated by communications:read, so a read grant can change a communication

## Goal

S-0098's planner noticed that `herald/src/routes/communications.ts` (about line 178) gates its `PATCH` route with `communications:read`, so a token holding only a read grant can change a communication (TH-0176). Gate the write route with the write grant the rest of herald's write routes use, or record why the read grant is intended.

## Acceptance criteria
- [ ] herald's PATCH communications route answers 403 to a token holding only `communications:read`, with a behavior spec, or the story records why the read grant is intended
- [ ] the herald tier passes

## Tasks

## Notes

Raised by the operator on TH-0176.

### Planning

The plan waits on TH-0177. Herald has no write grant for communications: ADR-0051's closed vocabulary lists `communications:read` alone, and `herald/TESTING.md` records the read gate as deliberate. TH-0177 asks which grant gates the retry and for the cost of delay inputs. Its options are a new `communications:manage` (recommended), reusing `communication-types:manage`, or keeping the read gate.

The touches, the tasks, and the figures follow the answer. `flai touches suggest` has nothing to start from while the story declares no touches. `flai forecast` gives 5m from size 2 with no touches; that will be reviewed once the touches are known. `flai cod` has no inputs to work from.

Touches predicted from the code layout, per option, to be written once TH-0177 is answered:

- All options: `herald/TESTING.md`, which records the read gate today.
- A and B: `herald/src/routes/communications.ts` (the gate and its comment), `herald/spec/behavior/communications.spec.ts` (the 403 spec and the retry tests' grant), and `design/stories/herald/006-permission-enforcement-middleware.md` (the route's grant row). The e2e and integration specs that retry with a read-only token would need the new grant: `herald/spec/e2e/comms-ingestion-and-delivery.spec.ts`, `herald/spec/e2e/template-versioning-flow.spec.ts`, `herald/spec/e2e/unsubscribe-and-suppression-flow.spec.ts`, and `herald/spec/integration/herald.integration.spec.ts`, each to be confirmed by reading it.
- A only: a new ADR extending ADR-0051, `tower/src/lib/permissions.ts` (`PERMISSION_CATALOG`), `tower/src/routes/provisioning.ts` (the first admin's grants), `steward/src/routes/tenants/[slug]/+page.svelte` (the grants steward lists), and `scripts/golden-path-admin-grants.test.sh` (the first admin's expected grants). `web/src/lib/permissions.ts` already gates on `communications:manage`.
