---
id: T-0488
type: task
nature: remediation
title: "Herald gates the communication retry with communications:manage and answers 403 to a read-only token"
status: done
parent: S-0102
owner: bytepunx
created: 2026-12-16T02:34:22Z
updated: 2026-12-16T02:44:51Z
transitions:
  - to: ready
    at: 2026-12-16T02:40:17Z
    by: agent-S-0102
  - to: in-progress
    at: 2026-12-16T02:40:17Z
    by: agent-S-0102
  - to: done
    at: 2026-12-16T02:44:51Z
    by: agent-S-0102
stream: S-0102
tags: [herald]
touches: [herald/src/routes/communications.ts, herald/spec/behavior/communications.spec.ts, herald/spec/e2e/unsubscribe-and-suppression-flow.spec.ts, herald/TESTING.md, design/stories/herald/006-permission-enforcement-middleware.md]
after: [T-0486]
usage:
  source: log
  seconds: 274
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 20
      output: 1796
      cache_read: 1685904
      cache_write: 13238
      cost: 0.4736
  strategic:
    - kind: orchestrator
      seconds: 3
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 0
          output: 8
          cache_read: 21888
          cache_write: 606
          cost: 0.0242
---
# T-0488 Herald gates the communication retry with communications:manage and answers 403 to a read-only token

## Work

Gate herald's `PATCH /tenants/{tenantSlug}/communications/{id}` with `communications:manage`, as ADR-0122 decides:

- `herald/src/routes/communications.ts`: change `requirePermission('communications:read')` at line 178 to `communications:manage`, and rewrite the comment at lines 169 to 177, which says ADR-0051 has no manage grant, to cite ADR-0122. The GET routes keep `communications:read`.
- `herald/spec/behavior/communications.spec.ts`: add a spec that a token holding only `communications:read` gets 403 from the PATCH, and mint `communications:manage` for the PATCH tests at lines 190, 197, and 203, which use the read-only `headers` at line 34 today.
- `herald/spec/e2e/unsubscribe-and-suppression-flow.spec.ts`: mint `communications:manage` for the retry at line 117; the GET at line 89 keeps its read token.
- `herald/TESTING.md`: rewrite lines 262 to 270, which record the read gate as deliberate.
- `design/stories/herald/006-permission-enforcement-middleware.md`: add the retry's row, gated by `communications:manage`, to the route table at lines 61 to 65.

Waits for T-0486, whose ADR this task's comment, TESTING.md, and Story 006 cite.

## Done when

- The PATCH answers 403 to a token holding only `communications:read`, and a behavior spec shows it.
- The PATCH answers as before to a token holding `communications:manage`.
- The herald tier passes with `flai test` on these paths.

## Notes
