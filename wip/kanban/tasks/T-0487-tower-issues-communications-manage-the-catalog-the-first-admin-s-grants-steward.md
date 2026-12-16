---
id: T-0487
type: task
nature: remediation
title: "Tower issues communications:manage: the catalog, the first admin's grants, steward's list, and the admin-grants test"
status: done
parent: S-0102
owner: bytepunx
created: 2026-12-16T02:34:16Z
updated: 2026-12-16T02:44:46Z
transitions:
  - to: ready
    at: 2026-12-16T02:40:16Z
    by: agent-S-0102
  - to: in-progress
    at: 2026-12-16T02:40:16Z
    by: agent-S-0102
  - to: done
    at: 2026-12-16T02:44:46Z
    by: agent-S-0102
stream: S-0102
tags: [tower, steward]
touches: [tower/src/lib/permissions.ts, tower/src/routes/provisioning.ts, "steward/src/routes/tenants/[slug]/+page.svelte", scripts/golden-path-admin-grants.test.sh]
after: [T-0486]
usage:
  source: log
  seconds: 270
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 17
      output: 1462
      cache_read: 1372224
      cache_write: 10775
      cost: 0.3854
  strategic:
    - kind: orchestrator
      seconds: 3
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 0
          output: 8
          cache_read: 21889
          cache_write: 607
          cost: 0.0242
---
# T-0487 Tower issues communications:manage: the catalog, the first admin's grants, steward's list, and the admin-grants test

## Work

Make tower issue `communications:manage`, as ADR-0122 decides:

- `tower/src/lib/permissions.ts`: add `communications:manage` to `PERMISSION_CATALOG` next to `communications:read` (line 24), and cite ADR-0122 in the comment at lines 6 to 12 that calls the list ADR-0051's table.
- `tower/src/routes/provisioning.ts`: add it to `FULL_TENANT_PERMISSIONS` (line 99), 22 grants in all, and keep the comment at lines 85 to 90 true.
- `steward/src/routes/tenants/[slug]/+page.svelte`: add it to steward's copy of `FULL_TENANT_PERMISSIONS` (line 69) and keep the comments at lines 50 to 60 true.
- `scripts/golden-path-admin-grants.test.sh`: add it to the expected list (line 43), change the count from 21 to 22 (lines 9 and 96), and add it to the loop at line 111.

Waits for T-0486, whose ADR names the grant and its scope that these comments cite.

## Done when

- Tower's catalog and the first admin's grants hold `communications:manage`, and steward lists it.
- `scripts/golden-path-admin-grants.test.sh` expects 22 grants and passes.
- The tower and steward tiers pass with `flai test` on these paths.

## Notes
