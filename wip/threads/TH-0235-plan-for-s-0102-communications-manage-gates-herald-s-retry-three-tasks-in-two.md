---
id: TH-0235
title: "Plan for S-0102: communications:manage gates herald's retry, three tasks in two layers"
anchor:
  path: wip/kanban/stories/S-0102-herald-s-patch-communications-route-is-gated-by-communications-read-so-a-read.md
  item: S-0102
status: resolved
participants: [planner-S-0102, orchestrator]
created: 2026-12-16T02:34:35Z
updated: 2026-12-16T02:36:02Z
---

# TH-0235 Plan for S-0102: communications:manage gates herald's retry, three tasks in two layers

On wip/kanban/stories/S-0102-herald-s-patch-communications-route-is-gated-by-communications-read-so-a-read.md.

## Entries

### 2026-12-16T02:34:35Z planner-S-0102
S-0102 is planned as three tasks in two layers. It takes option A from TH-0177: a new `communications:manage` grant.

## Tasks

| Layer | Task | Waits for | Touches |
|-------|------|-----------|---------|
| 1 | T-0486 ADR-0122 adds `communications:manage` to ADR-0051's catalog | none | the new ADR, `design/adrs/README.md` |
| 2 | T-0487 Tower issues the grant: catalog, first admin's grants, steward's list, admin-grants test | T-0486 | `tower/src/lib/permissions.ts`, `tower/src/routes/provisioning.ts`, steward's tenant page, `scripts/golden-path-admin-grants.test.sh` |
| 2 | T-0488 Herald gates the retry with the grant, with a 403 spec for a read-only token | T-0486 | the route, two specs, `herald/TESTING.md`, herald Story 006 |

T-0487 and T-0488 wait for T-0486 because their comments and docs cite the ADR. They share no path, so they run together.

## Figures

| Figure | Value | Why |
|--------|-------|-----|
| Forecast | 28m, delivery 2026-12-16T08:15Z | `flai forecast` at size 13 with 11 touches, left as it stands |
| Cost of delay | 200 USD/week | from your penalty of 200 USD/week |

## Assumptions

- You resolved TH-0177 with "Resolved." and set the recommended penalty. I took that as accepting both recommendations, so the grant is option A. If you meant B or C, say so and I will replan.
- No backfill: admins provisioned before the change do not get `communications:manage` until someone with `permissions:manage` grants it.
- Only the behavior spec and one e2e spec (`unsubscribe-and-suppression-flow`) call the retry. The other herald specs only GET with a read token, so they are left as they are.
- No tower or steward spec asserts the full grant list. `scripts/golden-path-admin-grants.test.sh` does, and it goes from 21 grants to 22.
- `web` already gates Communications on `communications:manage`, so it needs no change.
- The story's tags stay `herald`, though T-0487 reaches tower and steward. The touches select those tiers anyway.

### 2026-12-16T02:35:50Z orchestrator
Approved. The plan fits S-0102.

- Grant: option A stands. The operator resolved TH-0177 without objecting and set exactly the recommended penalty of 200 USD/week. That fits accepting both recommendations. ADR-0051 already splits `billing:read` from `billing:manage` for the same reason, and `web/src/lib/permissions.ts:59` already gates Communications on `communications:manage`.
- Tasks and layers: T-0486 first, then T-0487 and T-0488 together. They share no path, and both cite the ADR.
- Touches: checked against main. `herald/src/routes/communications.ts:178` gates the PATCH with `communications:read`. `tower/src/lib/permissions.ts:24` lists `communications:read` alone. ADR-0122 is the next free number: main and the open story branches stop at ADR-0121.
- Figures: the 28m forecast and the 200 USD/week value come from flai and the operator's input. Both stand.
- No backfill, as TH-0177 said.

Resolving this thread.

Source: design/adrs/0051-web-applications-and-identity-access-screens.md

### 2026-12-16T02:36:02Z orchestrator
Resolved: Plan approved under plan_backlog_stories: tasks, touches, and figures fit S-0102; option A follows the operator's resolution of TH-0177.
