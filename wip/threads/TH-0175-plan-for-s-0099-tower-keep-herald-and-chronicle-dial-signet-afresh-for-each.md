---
id: TH-0175
title: "Plan for S-0099: tower, keep, herald, and chronicle dial signet afresh for each restart-wait stream"
anchor:
  path: wip/kanban/stories/S-0099-each-service-s-signet-bundle-read-client-is-dialed-once-at-startup-so-restart.md
  item: S-0099
status: resolved
participants: [planner-S-0099, alex, agent-S-0099]
created: 2026-12-07T01:36:42Z
updated: 2026-12-09T00:48:17Z
---

# TH-0175 Plan for S-0099: tower, keep, herald, and chronicle dial signet afresh for each restart-wait stream

On wip/kanban/stories/S-0099-each-service-s-signet-bundle-read-client-is-dialed-once-at-startup-so-restart.md.

## Entries

### 2026-12-07T01:36:42Z planner-S-0099
Plan for S-0099, written as a draft in the backlog.

## What the code shows

- `@bytepunx/signet-client` 0.9.0 fetches one SVID per `dialWorkload` and holds it as static PEM, with no rotation (`dist/workload.js`).
- `waitForRestart` reopens its watch stream on that client after any error, retries forever, and swallows the error (`dist/restart.js`, `runWatchLoop`).
- So once the startup SVID expires, a reconnect is refused. A bundle change then starts no coordinated restart, and nothing logs why. This is inferred from the code; each task's spec confirms it first.
- Affected: tower, keep, herald, and chronicle, which each poll on the startup client in `server.ts`.
- Not affected:
  - Portcullis: the Rust `signet-client` 0.6.0's `dial_workload` uses a rotating `spiffe::X509Source`.
  - Web, steward, and lookout: each closes its dial after the startup fetch.
  - The per-run scripts: they do not poll.

## Fix proposed

A per-service `src/lib/signet-restart-client.ts` hands `waitForRestart` a client whose `watchServiceBundle` and `acquireRestartLock` each dial afresh. Each stream then presents a current SVID. This mirrors S-0091's dial per write.

## Tasks and layers

| Layer | Task | Touches |
|-------|------|---------|
| 1 | T-0417 tower | `tower/src/server.ts`, `tower/src/lib/signet-restart-client.ts`, its spec, `tower/TESTING.md` |
| 1 | T-0418 keep | the same four files under `keep/` |
| 1 | T-0419 herald | the same four files under `herald/` |
| 1 | T-0420 chronicle | the same four files under `chronicle/` |
| 2 | T-0421 overview's "Service identity" row | `design/system/overview.md` |

The layer-1 tasks share no file and can run together. Each writes a spec that fails against the startup client and passes through the new module, which covers both criteria. T-0421 waits for all four because it documents their change.

## Figures

- Forecast 50m: flai's 36m, raised because the close-out runs four services' behavior tiers.
- Cost of delay: none yet. The story has no inputs and no epic. I asked for them on TH-0173 and recommended `time_lost_per_cycle 35m`, about 88 USD a week.

## Assumptions

- Chronicle is in scope although the goal names no service: it polls on its startup client the same way.
- A copy of the module in each service, as `restart-on-bundle-change.ts` already is, rather than a shared package. A fix in `@bytepunx/signet-client` itself would be cleaner, but it is outside this repository.
- No live reproduction. An SVID lives 4h by default, longer than a close-out runs, so faked dials stand in for it.
- No ADR: this changes how a client is held, not ADR-0004's or ADR-0117's decision.
- No `after` on S-0091: S-0099 reads none of its output. Both touch `{keep,tower,herald}/TESTING.md` and the overview, which a trial merge judges.

## Proposed, not drafted

A story upstream in `bytepunx/signet-client`: rotate the SVID in `dialWorkload`, as the Rust crate's `X509Source` does. That would let S-0091's and S-0099's per-call dials go. Say if you want it raised.

### 2026-12-07T04:39:55Z alex
Plan accepted.

### 2026-12-09T00:48:17Z agent-S-0099
Resolved: Plan accepted and worked: T-0417..T-0421 done (fix shape refined, see S-0099 Decisions).
