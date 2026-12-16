---
id: S-0102
type: story
nature: remediation
title: "Herald's PATCH communications route is gated by communications:read, so a read grant can change a communication"
status: done
owner: alex
created: 2026-12-07T04:40:05Z
updated: 2026-12-16T05:01:01Z
transitions:
  - to: ready
    at: 2026-12-16T02:38:53Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-16T02:38:59Z
    by: agent-S-0102
  - to: review
    at: 2026-12-16T03:06:18Z
    by: agent-S-0102
  - to: in-progress
    at: 2026-12-16T03:20:09Z
    by: flai
  - to: review
    at: 2026-12-16T03:41:18Z
    by: agent-S-0102
  - to: done
    at: 2026-12-16T05:01:01Z
    by: bytepunx
tags: [herald]
topics: [authorization]
touches: [herald/src/routes/communications.ts, herald/spec/behavior/communications.spec.ts, herald/spec/e2e/unsubscribe-and-suppression-flow.spec.ts, herald/TESTING.md, design/stories/herald/006-permission-enforcement-middleware.md, tower/src/lib/permissions.ts, tower/src/routes/provisioning.ts, "steward/src/routes/tenants/[slug]/+page.svelte", scripts/golden-path-admin-grants.test.sh, design/adrs/0122-communications-manage-gates-herald-s-communication-retry.md, design/adrs/README.md, design/issues/I-0102-flai-check-finds-roles-baseline-outside-the-story-at-close-out.md, design/issues/summary.md, design/issues/I-0092-after-the-golden-path-s-step-6b-rotates-acme-s-identity-hash-key-the-next-run-s.md, design/issues/I-0107-flai-s-send-back-from-review-appends-its-transition-line-straight-after-a-table.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 2921
  priced_by: harness
  turns:
    - day: 2026-12-16
      ceremony: 6
      test_runs: 3
      hand_edits: 1
      work: 216
  subagents:
    - type: fork
      runs: 2
      calls: 15
      cost: 0.5831
      last: 2026-12-16T02:40:29Z
  models:
    - model: claude-opus-5-5
      input: 506
      output: 46555
      cache_read: 46940764
      cache_write: 277837
      cost: 12.4482
  strategic:
    - kind: planner
      seconds: 63219
      estimated: true
      models:
        - model: claude-haiku-5-5
          input: 14
          output: 8845
          cache_read: 266342
          cache_write: 67045
          cost: 0.0155
        - model: claude-opus-5-5
          input: 715
          output: 49049
          cache_read: 41311597
          cache_write: 439814
          cost: 14.6384
    - kind: orchestrator
      seconds: 117
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 54
          output: 413
          cache_read: 1641696
          cache_write: 316500
          cost: 2.1013
cost_of_delay:
  inputs:
    penalty_per_week: 200
    by: bytepunx
    at: 2026-12-16T02:24:09Z
  value: 200
  by: planner-S-0102
  at: 2026-12-16T02:33:55Z
forecast:
  duration: 28m
  delivery: 2026-12-16T08:15:00Z
  basis: "flai forecast: median 129 s per unit of size over 25 done remediation stories on claude-opus-5-5 in the large band, times size 13 (2 criteria, 11 touches), left as it stands"
  by: planner-S-0102
  at: 2026-12-16T02:33:55Z
finalized:
  by: bytepunx
  at: 2026-12-07T20:02:06Z
---
# S-0102 Herald's PATCH communications route is gated by communications:read, so a read grant can change a communication

## Goal

S-0098's planner noticed that `herald/src/routes/communications.ts` (about line 178) gates its `PATCH` route with `communications:read`, so a token holding only a read grant can change a communication (TH-0176). Gate the write route with the write grant the rest of herald's write routes use, or record why the read grant is intended.

## Acceptance criteria
- [x] herald's PATCH communications route answers 403 to a token holding only `communications:read`, with a behavior spec, or the story records why the read grant is intended
- [x] the herald tier passes

## Tasks
- T-0486 ADR-0122 adds communications:manage to ADR-0051's grant catalog and gates herald's retry with it
- T-0487 Tower issues communications:manage: the catalog, the first admin's grants, steward's list, and the admin-grants test
- T-0488 Herald gates the communication retry with communications:manage and answers 403 to a read-only token

## Notes

Raised by the operator on TH-0176.

### Planning

TH-0177 asked which grant gates the retry and for the cost of delay inputs. The operator resolved it and set the recommended penalty of 200 USD/week. The plan takes the recommended grant too: option A, a new `communications:manage`. ADR-0051's closed vocabulary lists `communications:read` alone, so a new ADR extends it, tower issues the grant, and herald gates the retry with it. Admins provisioned before the change get no backfill, as TH-0177 said. The plan's thread names this assumption.

The story has no `after`: it reads nothing another open story writes.

Touches. `flai touches suggest` had nothing to start from while the story declared none. Seeded with the route, `herald/TESTING.md`, and tower's catalog, its co-change list named herald's server, package files, and tower's account and organization routes, none of which the change reaches. Each touch below comes from the design or the code layout, confirmed by reading the files:

| Touch | Source | Why |
|-------|--------|-----|
| `herald/src/routes/communications.ts` | design | the gate at line 178 and its comment at lines 169 to 177 |
| `herald/spec/behavior/communications.spec.ts` | layout | the PATCH tests mint `communications:read` at line 34; the 403 spec goes here |
| `herald/spec/e2e/unsubscribe-and-suppression-flow.spec.ts` | layout | its retry at line 117 uses a read-only token |
| `herald/TESTING.md` | design | lines 262 to 270 record the read gate as deliberate |
| `design/stories/herald/006-permission-enforcement-middleware.md` | design | its route table has no row for the retry |
| `tower/src/lib/permissions.ts` | design | `PERMISSION_CATALOG` |
| `tower/src/routes/provisioning.ts` | layout | the first admin's `FULL_TENANT_PERMISSIONS`, 21 grants today |
| `steward/src/routes/tenants/[slug]/+page.svelte` | layout | steward's copy of `FULL_TENANT_PERMISSIONS` |
| `scripts/golden-path-admin-grants.test.sh` | layout | asserts the first admin's 21 grants |
| `design/adrs/0122-communications-manage-gates-herald-s-communication-retry.md` | design | the new ADR extending ADR-0051, numbered after ADR-0121 |
| `design/adrs/README.md` | layout | the ADR index |

The other e2e and integration specs, herald's integration spec, and the ingestion and template-versioning e2e specs only GET with a read token, so they stay out. `web/src/lib/permissions.ts` already gates Communications on `communications:manage`. No tower or steward spec asserts the catalog or the first admin's list.

Figures:

| Figure | Value | Why |
|--------|-------|-----|
| Forecast | 28m, delivery 2026-12-16T08:15Z | `flai forecast` at size 13 with the 11 touches, left as it stands: three small tasks, each a few lines plus specs |
| Cost of delay | 200 USD/week | `flai cod` from the operator's penalty of 200 USD/week, with no time lost per cycle |

- 2026-12-16T03:20:09Z: moved to in-progress: flai serve's checks of S-0102 against its kluster namespace ended failed, at the check golden-path, at commit 61e3130f4eee
