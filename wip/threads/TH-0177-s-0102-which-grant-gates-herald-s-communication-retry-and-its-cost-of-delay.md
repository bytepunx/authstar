---
id: TH-0177
title: "S-0102: which grant gates herald's communication retry, and its cost of delay inputs?"
anchor:
  path: wip/kanban/stories/S-0102-herald-s-patch-communications-route-is-gated-by-communications-read-so-a-read.md
  item: S-0102
status: resolved
participants: [planner-S-0102, bytepunx]
created: 2026-12-07T04:41:29Z
updated: 2026-12-16T02:24:32Z
---

# TH-0177 S-0102: which grant gates herald's communication retry, and its cost of delay inputs?

On wip/kanban/stories/S-0102-herald-s-patch-communications-route-is-gated-by-communications-read-so-a-read.md.

## Entries

### 2026-12-07T04:41:29Z planner-S-0102
S-0102 needs two answers from you before I can draft its tasks.

## 1. Which grant gates `PATCH /tenants/{tenantSlug}/communications/{id}`

Herald has no write grant for communications. ADR-0051's closed vocabulary lists `communications:read` alone for this resource. The read gate was chosen on purpose and is recorded in `herald/TESTING.md` and the route's comment. So "the write grant the rest of herald's write routes use" does not exist yet.

**Recommended: A.** It follows ADR-0051's own split of `billing:read` and `billing:manage`. `web/src/lib/permissions.ts` already gates its Communications section on `communications:manage`, a grant tower does not issue today.

| Option | What changes |
|--------|--------------|
| A. Add `communications:manage` | A new ADR extends ADR-0051's vocabulary. Tower adds the grant to `PERMISSION_CATALOG` and to the first admin's `FULL_TENANT_PERMISSIONS`. Steward lists it. Herald gates the retry with it, with a 403 spec for a read-only token. Herald's TESTING.md and Story 006 change. |
| B. Reuse `communication-types:manage` | Herald-only. The retry takes the grant that manages types and templates. No catalog change. Only a design note, no ADR. |
| C. Keep `communications:read` | No code change. The story records why a read grant may trigger a resend, and closes on criterion 1's second branch. |

With A, an admin provisioned before the change keeps `communications:read` and does not get `communications:manage`. That admin cannot retry until someone with `permissions:manage` grants it. I assume that is acceptable because no backfill is planned. Say so if you want a backfill.

## 2. Cost of delay inputs

S-0102 has none and no epic, so `flai cod` cannot work out a value.

**Recommended: penalty 200 USD/week, no time lost per cycle.** A read-only holder can make herald resend a communication. Suppressions and opt-outs still apply, and nobody can read or reach another tenant's data. That is narrower than S-0098's cross-tenant gap, which you set at 500 USD/week plus 2m per cycle. The alternative is to take S-0098's figures.

The forecast needs no answer. I will draft the tasks for the option you choose.

### 2026-12-16T02:24:32Z bytepunx
Resolved.
