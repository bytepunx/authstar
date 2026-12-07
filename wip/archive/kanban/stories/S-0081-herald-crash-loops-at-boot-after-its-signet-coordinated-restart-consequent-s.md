---
id: S-0081
type: story
nature: remediation
title: "Herald crash-loops at boot after its signet-coordinated restart: consequent's dispatch throws reading 'actor' of null in seedBuiltInTemplates, so golden-path step 5's restart wait times out"
status: done
owner: bytepunx
created: 2026-12-05T20:09:32Z
updated: 2026-12-06T08:08:10Z
transitions:
  - to: ready
    at: 2026-12-06T07:23:25Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-06T07:23:30Z
    by: agent-S-0081
  - to: review
    at: 2026-12-06T07:55:55Z
    by: agent-S-0081
  - to: done
    at: 2026-12-06T08:08:10Z
    by: bytepunx
tags: [herald]
topics: [postgres, boot, restart]
touches: [herald/src/lib/pg-pool.ts, herald/spec/behavior/pg-pool.spec.ts, herald/spec/integration/pg-connection-loss.integration.spec.ts, herald/package.json, herald/package-lock.json, herald/src/server.ts, herald/src/purge-retention.ts, herald/src/lib/seed-templates.ts, herald/src/lib/boot-consequent.ts, herald/spec/behavior/seed-templates.spec.ts, herald/spec/behavior/boot-consequent.spec.ts, herald/spec/integration/boot-seed-pg-loss.integration.spec.ts, herald/TESTING.md, design/tech/tech-stack.md, design/issues/I-0057-herald-crash-loops-at-boot-after-its-signet-coordinated-restart-consequent-s.md, design/issues/summary.md]
after: [S-0074]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1956
  priced_by: harness
  turns:
    - day: 2026-12-06
      ceremony: 1
      hand_edits: 1
      work: 50
  models:
    - model: claude-opus-5-5
      input: 230
      output: 58092
      cache_read: 17508419
      cache_write: 286713
      cost: 6.6909
  strategic:
    - kind: planner
      seconds: 24
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 51
          output: 5779
          cache_read: 2899062
          cache_write: 54081
          cost: 1.2556
    - kind: orchestrator
      seconds: 50
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 36
          output: 214
          cache_read: 1193467
          cache_write: 119846
          cost: 1.4047
cost_of_delay:
  inputs:
    time_lost_per_cycle: 20m
    by: flai
    at: 2026-12-05T20:09:32Z
  value: 50
  by: planner-S-0081
  at: 2026-12-05T20:14:51Z
forecast:
  duration: 2h30m
  delivery: 2026-12-07T13:00:00Z
  basis: "Its own forecast of 2h30m; 2nd in the pull order with an in-progress limit of 2, behind S-0076 and S-0079."
  by: flai
  at: 2026-12-06T06:32:06Z
finalized:
  by: bytepunx
  at: 2026-12-06T07:22:40Z
---
# S-0081 Herald crash-loops at boot after its signet-coordinated restart: consequent's dispatch throws reading 'actor' of null in seedBuiltInTemplates, so golden-path step 5's restart wait times out

## Goal

This story remediates [I-0057](../../../design/issues/I-0057-herald-crash-loops-at-boot-after-its-signet-coordinated-restart-consequent-s.md), "Herald crash-loops at boot after its signet-coordinated restart: consequent's dispatch throws reading 'actor' of null in seedBuiltInTemplates, so golden-path step 5's restart wait times out". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0057 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0057 is closed with `flai issue close I-0057 --reason` saying what fixed it

## Tasks
- T-0374 Herald's pg pool logs a dropped connection instead of exiting, and times out a dead one
- T-0376 Herald's boot builds consequent and seeds its templates again, within a bound, when the store fails
- T-0378 Herald's server and retention purge pass one pool with listeners to consequent-postgres 2.1.0, and boot through bootConsequent
- T-0380 An integration spec boots herald's store and seeding through a Postgres that drops it, and herald comes up
- T-0383 The tech stack records herald's pg pool and boot retry, the golden path passes step 5, and I-0057 is closed

## Notes

Cost of delay inputs set by flai from I-0057. time_lost_per_cycle 20m: 20m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-28T22:51:10Z, 6.9 days before this story; under one cycle counts as one).

### Planning

Proposed cause, read from the code at main:

1. `herald/src/server.ts` builds consequent-postgres 2.0.4 from a connection string. That pool has no `'error'` listener, no connect timeout, and no query timeout: the gap S-0049 closed in tower for I-0046 and left in herald.
2. consequent-postgres creates an actor type's tables on the type's first use. consequent 2.0.1 (`node_modules/consequent/dist/actors.js`, `getAdapter`) caches that adapter promise per type. When the shared Postgres drops the connection then, `onStoreAdapterFailure` logs the error and resolves `undefined`, and the cached adapter stays failed.
3. `seedBuiltInTemplates` is the first use of `template` at boot. Its `consequent.fetch` gets `undefined`, so it calls `handle`. `handle` gets a null instance from the same failed adapter, and `dispatch.js` `onInstance` throws reading `actor` of null.
4. Herald exits with a code that is not the restart code, so the restart supervisor (ADR-0117) ends the container. The kubelet's back-off then outlasts golden-path step 5's 120 s wait, as the instance's 4 restarts show.

Proposed fix: give herald tower's pool, and make herald's boot rebuild consequent and seed again within a bound when the store fails. A retry inside one consequent instance cannot recover, because the failed adapter stays cached.

Touches:

| Path | Source | Why |
|------|--------|-----|
| `herald/src/lib/pg-pool.ts`, `herald/spec/behavior/pg-pool.spec.ts` | design | New: herald's `createPgPool`, mirroring `tower/src/lib/pg-pool.ts` as S-0074 leaves it |
| `herald/spec/integration/pg-connection-loss.integration.spec.ts` | design | New: mirrors `tower/spec/integration/pg-connection-loss.integration.spec.ts` |
| `herald/package.json`, `herald/package-lock.json` | layout | consequent-postgres `^2.1.0`, which takes `initialize({ pool })`, and `pg` |
| `herald/src/server.ts`, `herald/src/purge-retention.ts` | layout | Both build consequent-postgres from a connection string today |
| `herald/src/lib/seed-templates.ts`, `herald/spec/behavior/seed-templates.spec.ts` | declared by the issue's stack | The seeding that throws |
| `herald/src/lib/boot-consequent.ts`, `herald/spec/behavior/boot-consequent.spec.ts` | design | New: the bounded rebuild-and-seed retry |
| `herald/spec/integration/boot-seed-pg-loss.integration.spec.ts` | design | New: the reproduction against a real Postgres |
| `herald/TESTING.md`, `design/tech/tech-stack.md` | layout | Test counts; the tech-stack paragraph that names tower's pool and I-0046 |
| `design/issues/I-0057-…`, `design/issues/summary.md` | criteria | `flai issue close I-0057` |

`flai touches suggest S-0081` listed nothing, because the story declared no touches. No folder touch is kept.

After: S-0074. Herald's `pg-pool.ts` copies tower's `createPgPool` as S-0074 leaves it: the `Client` subclass that gives consequent's event-stream cursors a 25 s bound (`PG_STREAM_TIMEOUT_MS`), decided on TH-0147. Without that, herald's copy would bring I-0064 with it. Herald reads cursors in `herald/src/routes/communications.ts`.

Forecast: 2h30m. `flai forecast S-0081` gave 39m: 129 s per unit over 15 large-band remediation stories, times size 18 (2 criteria, 16 touches). That is raised because S-0049, tower's pool for I-0046, was forecast at 2h, and it was only the pool part of this work. This story adds the boot retry, a second testcontainers spec, and a kluster golden-path run, which takes several minutes. Delivery is moved by the same 1h51m, to 2026-12-06T09:17Z.

Cost of delay: 50 USD a week, as `flai cod S-0081` works it out from the 20m input at 150 USD an hour. It stands: one occurrence in one cycle, and a golden-path failure costs a re-run, not an outage.
