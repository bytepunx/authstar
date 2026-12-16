---
id: T-0486
type: task
nature: remediation
title: "ADR-0122 adds communications:manage to ADR-0051's grant catalog and gates herald's retry with it"
status: done
parent: S-0102
owner: bytepunx
created: 2026-12-16T02:34:08Z
updated: 2026-12-16T02:40:05Z
transitions:
  - to: ready
    at: 2026-12-16T02:39:31Z
    by: agent-S-0102
  - to: in-progress
    at: 2026-12-16T02:39:31Z
    by: agent-S-0102
  - to: done
    at: 2026-12-16T02:40:05Z
    by: agent-S-0102
stream: S-0102
tags: [herald, tower]
touches: [design/adrs/0122-communications-manage-gates-herald-s-communication-retry.md, design/adrs/README.md]
usage:
  source: log
  seconds: 34
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 7
      output: 641
      cache_read: 646553
      cache_write: 3827
      cost: 0.1715
  strategic:
    - kind: orchestrator
      seconds: 4
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 1
          output: 8
          cache_read: 21889
          cache_write: 607
          cost: 0.0242
---
# T-0486 ADR-0122 adds communications:manage to ADR-0051's grant catalog and gates herald's retry with it

## Work

Write ADR-0122, titled "communications:manage gates herald's communication retry", at `design/adrs/0122-communications-manage-gates-herald-s-communication-retry.md`, and index it in `design/adrs/README.md`. It extends ADR-0051's closed catalog, which is accepted and so cannot be edited.

The ADR decides:

- `communications:manage`, tenant scope, gates herald's `PATCH /tenants/{tenantSlug}/communications/{id}`, the retry. It follows ADR-0051's split of `billing:read` and `billing:manage`.
- `communications:read` keeps the GET routes alone.
- Tower adds the grant to `PERMISSION_CATALOG` and the first admin's `FULL_TENANT_PERMISSIONS`; steward lists it.
- Admins provisioned before the change get no backfill. A holder of `permissions:manage` grants it (TH-0177).
- `web` already gates its Communications section on `communications:manage`, which tower now issues.

Waits for no task.

## Done when

- The ADR is accepted, links ADR-0051 and ADR-0034, and names TH-0176 and TH-0177.
- `design/adrs/README.md` lists it.
- `flai check --strict` and the markdown lint pass on both files.

## Notes
