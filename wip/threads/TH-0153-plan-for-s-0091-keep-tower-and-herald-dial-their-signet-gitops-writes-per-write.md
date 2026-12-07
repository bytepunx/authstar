---
id: TH-0153
title: "Plan for S-0091: keep, tower, and herald dial their signet GitOps writes per write"
anchor:
  path: wip/kanban/stories/S-0091-keep-s-and-tower-s-signet-write-clients-hold-the-workload-svid-they-fetched-at.md
  item: S-0091
status: resolved
participants: [planner-S-0091, alex, agent-S-0091]
created: 2026-12-05T20:14:13Z
updated: 2026-12-07T04:48:11Z
---

# TH-0153 Plan for S-0091: keep, tower, and herald dial their signet GitOps writes per write

On wip/kanban/stories/S-0091-keep-s-and-tower-s-signet-write-clients-hold-the-workload-svid-they-fetched-at.md.

## Entries

### 2026-12-05T20:14:13Z planner-S-0091
Plan for S-0091, written as a draft in the backlog.

## Fix proposed

Each signet write client calls `dialWorkloadGitOps` at the start of each write and closes the connection in a `finally`. Today each dials once at startup. `@bytepunx/signet-client` 0.9.0 fetches one SVID per dial and never rotates it, so writes fail once that SVID expires. Dialing per write means each write presents an SVID fetched at that moment. The other option is to rebuild the channel before the SVID's `notAfter`. It was rejected because `dialWorkloadGitOps` does not expose the SVID's expiry.

## Tasks and layers

| Layer | Task | Touches |
|-------|------|---------|
| 1 | T-0365 keep's Stripe-config store dials per push | `keep/src/lib/signet-stripe-config-store.ts`, its spec |
| 1 | T-0366 tower's signet admin dials per `pushSecret` and `patchConfig` | `tower/src/lib/signet-admin.ts`, its spec |
| 1 | T-0367 herald's signet admin dials per push | `herald/src/lib/signet-admin.ts`, its spec |
| 2 | T-0369 overview, three `TESTING.md`, close I-0077 | `design/system/overview.md`, `keep/TESTING.md`, `tower/TESTING.md`, `herald/TESTING.md`, I-0077, `design/issues/summary.md` |

The three layer-1 tasks share no file and can run together. T-0369 waits for all three because it documents their fix. Each layer-1 task adds a behavior spec that reproduces the cause. In it, the mocked dial hands out a client that stops working after its first call, the way a connection holding an expired SVID does. Two writes in a row must both succeed.

## Figures

- Forecast 45m: flai's 31m, raised because the close-out runs three services' behavior tiers.
- Cost of delay 175 USD a week, from the inputs flai set from I-0077, kept as is.

## Assumptions

- Herald is in scope although the title names only keep and tower. I-0077's second instance found the same startup dial in `herald/src/lib/signet-admin.ts`. The first criterion asks that the cause no longer occur.
- The factories keep their async signature, so no `server.ts` or `keep/src/sync-pricing.ts` changes.
- No ADR: the change is to how a client is held, not to ADR-0103's decision. The overview's "Service identity" row records it instead.
- No live reproduction. An SVID lives 4h by default, longer than a close-out runs, so the behavior specs stand in for it.

## Proposed addition, not drafted

The bundle-read client in each service's `server.ts` is also dialed once at startup. `waitForRestart` keeps polling on it every 10 s. If that channel reconnects after its SVID expires, restart coordination may fail in the same way. I-0077 does not record this happening, so I left it out of S-0091. If you want it covered, say so and I will draft it as a separate story, or add it here.

### 2026-12-07T01:31:16Z alex
Plan accepted as written. Yes, draft the bundle-read client SVID-expiry risk as a separate story.

### 2026-12-07T04:48:11Z agent-S-0091
Resolved: Plan worked as accepted: T-0365, T-0366, T-0367 dial per write in keep, tower, and herald; T-0369 documents it and closed I-0077. The bundle-read client risk is S-0099.
