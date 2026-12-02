---
id: S-0049
type: story
nature: remediation
title: Tower crashes on an unhandled pg 'error' event when the shared Postgres drops its connection, so a golden-path login gets 500
status: done
owner: bytepunx
created: 2026-11-27T23:29:07Z
updated: 2026-12-02T17:45:49Z
transitions:
  - to: ready
    at: 2026-11-29T12:11:35Z
    by: bytepunx
  - to: in-progress
    at: 2026-11-29T12:11:42Z
    by: agent-S-0049
  - to: review
    at: 2026-12-02T17:45:25Z
    by: agent-S-0049
  - to: done
    at: 2026-12-02T17:45:49Z
    by: bytepunx
blocked:
  - from: 2026-11-29T12:20:00Z
    until: 2026-12-02T17:12:43Z
    reason: awaiting the operator on TH-0089
tags: []
topics: [logging]
touches: [tower/src/lib/pg-pool.ts, tower/spec/behavior/pg-pool.spec.ts, tower/src/server.ts, tower/package.json, tower/package-lock.json, tower/spec/integration/pg-connection-loss.integration.spec.ts, tower/TESTING.md, design/tech/tech-stack.md, design/issues/I-0046-tower-crashes-on-an-unhandled-pg-error-event-when-the-shared-postgres-drops-its.md, design/issues/summary.md, tower/spec/integration/readiness.integration.spec.ts, design/issues/I-0064-tower-s-4-s-pg-query-timeout-also-bounds-consequent-s-event-stream-cursors-so-a.md]
after: [S-0031]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 890
  estimated: true
  priced_by: estimate
  turns:
    - day: 2026-11-29
      ceremony: 1
      test_runs: 6
      work: 30
    - day: 2026-12-02
      work: 24
  models:
    - model: claude-opus-5-5
      input: 206
      output: 33452
      cache_read: 15742664
      cache_write: 435916
      cost: 7.1894
  strategic:
    - kind: planner
      seconds: 12
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 5
          output: 786
          cache_read: 277711
          cache_write: 4401
          cost: 0.1065
    - kind: orchestrator
      seconds: 87
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 53
          output: 418
          cache_read: 1450498
          cache_write: 255537
          cost: 1.8487
cost_of_delay:
  inputs:
    time_lost_per_cycle: 19m
    by: flai
    at: 2026-11-27T23:29:07Z
  value: 47.5
  by: planner-S-0049
  at: 2026-11-27T23:38:51Z
forecast:
  duration: 2h
  delivery: 2026-11-30T12:13:00Z
  basis: "Its own forecast of 2h; 2nd in the pull order with an in-progress limit of 2, behind S-0042."
  by: flai
  at: 2026-11-29T08:21:08Z
finalized:
  by: bytepunx
  at: 2026-11-29T12:11:33Z
---
# S-0049 Tower crashes on an unhandled pg 'error' event when the shared Postgres drops its connection, so a golden-path login gets 500

## Goal

This story remediates [I-0046](../../../design/issues/I-0046-tower-crashes-on-an-unhandled-pg-error-event-when-the-shared-postgres-drops-its.md), "Tower crashes on an unhandled pg 'error' event when the shared Postgres drops its connection, so a golden-path login gets 500". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0046 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0046 is closed with `flai issue close I-0046 --reason` saying what fixed it

## Tasks
- T-0193 Tower's pg pool logs a dropped connection instead of exiting, and times out a dead one
- T-0282 Tower's server builds its contacts pool with createPgPool
- T-0283 An integration spec reproduces a dropped Postgres connection against tower's pool
- T-0321 Tower passes its own pool to consequent-postgres 2.1.0, so one pool with listeners serves both
- T-0322 The tech stack records tower's single pg pool and consequent-postgres 2.1.0, and I-0046 is closed

## Notes

Cost of delay inputs set by flai from I-0046. time_lost_per_cycle 19m: 25m per occurrence × 1 occurrence ÷ 1.3 cycles of 168h (first reported 2026-11-18T13:28:57Z, 9.4 days before this story).

### Planning

Proposed cause, from I-0046's instance and the code. Tower opens two `pg` pools, and neither has an `'error'` listener: its own, in `tower/src/server.ts`, used by the contact store; and the one `consequent-postgres` 2.0.6 builds inside `initialize()`, which tower cannot reach. When the shared Postgres drops a connection, pg-pool re-emits the client's error on the pool, and with no listener Node exits on `Unhandled 'error' event`. Neither pool sets `keepAlive`, `connectionTimeoutMillis`, or `query_timeout`, so a query on a dead connection hangs, as the 90 s wait in I-0046 did. Where the fix to `consequent-postgres`'s pool lands is asked on TH-0089.

`after`: S-0031, which adds `design/issues/I-0046-...md` on its branch. This story closes that issue, and the file is not on main until S-0031 is accepted.

Touches, and where each came from:

| Touch | Source |
|-------|--------|
| `tower/src/lib/pg-pool.ts` | layout: new module for the pool, beside `contact-store.ts` |
| `tower/spec/behavior/pg-pool.spec.ts` | layout: behavior tier of the new module |
| `tower/src/server.ts` | design: builds both pools today (`flai touches suggest` seed) |
| `tower/package.json`, `tower/package-lock.json` | co-change 18%: a `consequent-postgres` bump, if TH-0089 says so |
| `tower/spec/integration/pg-connection-loss.integration.spec.ts` | criterion 1: the reproducing test, testcontainers tier |
| `tower/TESTING.md` | co-change 36%: lists the specs |
| `design/tech/tech-stack.md` | design: says `consequent-postgres` owns Postgres access; records the pool |
| `design/issues/I-0046-...md`, `design/issues/summary.md` | criterion 2: `flai issue close` writes both |

`tower/src/lib/contact-store.ts` was a seed of `flai touches suggest` but takes a `Pool` already and needs no change. The other co-change paths (`build-app.ts`, `spiffe-mtls.ts`, the routes) changed with `server.ts` for other reasons and are left out. No folder touch is kept.

Figures:

- Forecast: `flai forecast` gave 1h9m from 345 s per unit of size over only 3 done medium-band remediation stories, times size 12. It is raised to 2h: the story reproduces a connection loss against a real Postgres in testcontainers and must pass the kluster golden path, which takes several minutes a run. Delivery is moved by the same 51m.
- Cost of delay: `flai cod` gave 47.50 USD a week from the operator's `time_lost_per_cycle` of 19m at 150 USD an hour. It stands: one occurrence is all I-0046 records.
