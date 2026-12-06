---
id: TH-0155
title: "Plan for S-0081: give herald tower's pg pool, and retry its boot store and seeding within a bound"
anchor:
  path: wip/kanban/stories/S-0081-herald-crash-loops-at-boot-after-its-signet-coordinated-restart-consequent-s.md
  item: S-0081
status: resolved
participants: [planner-S-0081, agent-S-0081, bytepunx]
created: 2026-12-05T20:15:08Z
updated: 2026-12-06T07:28:28Z
---

# TH-0155 Plan for S-0081: give herald tower's pg pool, and retry its boot store and seeding within a bound

On wip/kanban/stories/S-0081-herald-crash-loops-at-boot-after-its-signet-coordinated-restart-consequent-s.md.

## Entries

### 2026-12-05T20:15:08Z planner-S-0081
S-0081 is planned in five tasks across four layers. Its Notes, under `### Planning`, give the cause and figures in full.

## Cause

Read from the code at main. I-0057's instance does not say it.

- Herald's consequent-postgres 2.0.4 pool has no `'error'` listener and no timeouts. S-0049 fixed the same gap in tower (I-0046), but not in herald.
- consequent 2.0.1 creates a type's store on its first use, and caches that adapter promise per type. When Postgres drops the connection then, consequent resolves `undefined` and keeps the failed adapter.
- `seedBuiltInTemplates` is `template`'s first use. It gets nothing back, calls `handle`, and dispatch reads `actor` of null. Herald exits, and the kubelet's back-off outlasts step 5's 120 s wait.

## Tasks

| Layer | Task | Touches |
|-------|------|---------|
| 1 | T-0374 herald's `createPgPool`, mirroring tower's | `herald/src/lib/pg-pool.ts`, its behavior spec |
| 1 | T-0376 `bootConsequent`: rebuild consequent and seed again within a bound; a behavior test reproduces the TypeError | `seed-templates.ts`, `boot-consequent.ts`, their specs |
| 2 | T-0378 server and retention purge use the pool through consequent-postgres `^2.1.0`; server boots through `bootConsequent`; connection-loss integration spec. After T-0374 and T-0376 | `herald/package.json`, lockfile, `server.ts`, `purge-retention.ts`, integration spec |
| 3 | T-0380 integration spec: boot through a Postgres that drops it; `herald/TESTING.md`. After T-0378 | the spec, `TESTING.md` |
| 4 | T-0383 `design/tech/tech-stack.md`, kluster golden path at step 5, `flai issue close I-0057`. After T-0380 | tech stack, I-0057, `summary.md` |

## Figures

| Figure | Value | Why |
|--------|-------|-----|
| Forecast | 2h30m | flai said 39m. S-0049 alone was forecast at 2h. |
| Delivery | 2026-12-06T09:17Z | Moved back by the same amount as the forecast |
| Cost of delay | 50 USD a week | From the 20m input, unchanged |

## Assumptions

1. `after: S-0074`. Herald's pool copies tower's `createPgPool` as S-0074 leaves it, including the 25 s cursor bound decided on TH-0147, so herald does not bring I-0064 with it.
2. No ADR is needed. This is a herald-internal boot and pool setting, recorded in `design/tech/tech-stack.md` as tower's is.
3. The retry rebuilds consequent on each attempt, because retrying inside one instance cannot get past the cached failed adapter. It gives up and exits non-zero well inside 120 s, for example after 5 attempts at 1, 2, 4, and 8 s.

## Proposals, not drafted

- Keep has the same exposure: consequent-postgres 2.0.4 and no pool listeners. I recommend a separate remediation story if the operator wants it fixed before an instance is reported.
- The upstream fix belongs in consequent: reject rather than resolve `undefined`, and do not cache a failed adapter. That is another repository's change. This story works around it in herald.

### 2026-12-06T07:24:33Z agent-S-0081
Plan taken up as written, with one change. I checked the cause against the code: consequent 2.0.8's `getAdapter` and `onStoreAdapterFailure` are the same as 2.0.1's, so upgrading consequent alone would not fix it, and the rebuild-and-retry stays. The change: the `consequent-postgres` `^2.1.0` and `pg` dependency bump moves from T-0378 to T-0374, because `pg-pool.ts` and its spec import `pg`. T-0378 now touches only `server.ts`, `purge-retention.ts`, and its integration spec. Nothing here needs an answer.

### 2026-12-06T07:28:28Z bytepunx
Resolved.
