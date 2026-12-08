---
id: S-0101
type: story
nature: remediation
title: Keep crashes on an unhandled pg 'error' event, and its first request after a signet restart hangs on Postgres, so golden-path step 4c's plan mapping gets 500
status: done
owner: alex
created: 2026-12-07T04:40:05Z
updated: 2026-12-08T06:18:18Z
transitions:
  - to: ready
    at: 2026-12-07T22:15:49Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-07T23:50:55Z
    by: agent-S-0101
  - to: review
    at: 2026-12-08T05:40:29Z
    by: agent-S-0101
  - to: in-progress
    at: 2026-12-08T05:47:23Z
    by: flai
  - to: review
    at: 2026-12-08T05:54:47Z
    by: agent-S-0101
  - to: done
    at: 2026-12-08T06:18:18Z
    by: bytepunx
blocked:
  - from: 2026-12-08T00:36:12Z
    until: 2026-12-08T01:19:27Z
    reason: awaiting the operator on TH-0188
  - from: 2026-12-08T01:51:21Z
    until: 2026-12-08T05:33:21Z
    reason: awaiting the operator on TH-0188
tags: []
topics: [keep, postgres, node]
touches: [keep/src/lib/pg-pool.ts, keep/spec/behavior/pg-pool.spec.ts, keep/package.json, keep/package-lock.json, keep/src/server.ts, keep/src/sync-pricing.ts, keep/src/report-tenant-scope.ts, keep/spec/integration/pg-connection-loss.integration.spec.ts, keep/TESTING.md, design/tech/tech-stack.md, design/issues/I-0079-keep-crashes-on-an-unhandled-pg-error-event-and-its-first-request-after-a.md, design/issues/summary.md, keep/spec/behavior/boot-consequent.spec.ts, keep/spec/integration/boot-warm-pg-loss.integration.spec.ts, keep/src/lib/boot-consequent.ts, design/issues/I-0089-consequent-postgres-releases-a-client-to-the-pool-without-its-error-after-a.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 5458
  priced_by: harness
  empty_wakes: 1
  turns:
    - day: 2026-12-07
      ceremony: 1
      work: 24
    - day: 2026-12-08
      ceremony: 4
      empty_wakes: 1
      hand_edits: 2
      work: 113
  models:
    - model: claude-opus-5-5
      input: 488
      output: 104075
      cache_read: 46088823
      cache_write: 647673
      cost: 16.0521
  strategic:
    - kind: planner
      seconds: 129
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 96
          output: 15083
          cache_read: 4352450
          cache_write: 202413
          cost: 2.6831
    - kind: orchestrator
      seconds: 168
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 125
          output: 885
          cache_read: 3733088
          cache_write: 514500
          cost: 4.5575
cost_of_delay:
  inputs:
    time_lost_per_cycle: 20m
    by: flai
    at: 2026-12-07T04:40:05Z
  value: 50
  by: planner-S-0101
  at: 2026-12-07T04:41:35Z
forecast:
  duration: 35m
  delivery: 2026-12-08T08:36:00Z
  basis: "Its own forecast of 35m; 7th in the pull order with an in-progress limit of 2, behind S-0092, S-0094, S-0096, S-0097, S-0098, S-0099 and S-0100."
  by: flai
  at: 2026-12-07T23:09:38Z
finalized:
  by: bytepunx
  at: 2026-12-07T20:02:04Z
---
# S-0101 Keep crashes on an unhandled pg 'error' event, and its first request after a signet restart hangs on Postgres, so golden-path step 4c's plan mapping gets 500

## Goal

This story remediates [I-0079](../../../design/issues/I-0079-keep-crashes-on-an-unhandled-pg-error-event-and-its-first-request-after-a.md), "Keep crashes on an unhandled pg 'error' event, and its first request after a signet restart hangs on Postgres, so golden-path step 4c's plan mapping gets 500". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0079 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0079 is closed with `flai issue close I-0079 --reason` saying what fixed it

## Tasks
- T-0426 Keep's pg pool logs a dropped connection instead of exiting, and times out a dead one
- T-0427 Keep's server and one-shot jobs hand one createPgPool pool to consequent-postgres and end it once
- T-0428 An integration spec drops keep's Postgres connections and shows keep's pool logs the drop, survives it, and fails a dead query in seconds
- T-0429 The tech stack records keep's pg pool, golden-path step 4c passes in the story's namespace, and I-0079 is closed
- T-0435 Keep warms every actor type's stores before its port opens, building a fresh consequent and trying again when a store fails to initialize

## Notes

Cost of delay inputs set by flai from I-0079. time_lost_per_cycle 20m: 20m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-07T01:00:11Z, 0.2 days before this story; under one cycle counts as one).

### Planning

Proposed fix, from I-0079's instance and its recommendation: give keep the `createPgPool` that tower (S-0049, I-0046) and herald (S-0081, I-0057) have. One `pg` pool with an `'error'` listener on the pool and on each client, `keepAlive`, a 2 s connect timeout, a 4 s query timeout, and a 25 s cursor bound (`StreamBoundClient`, I-0064). Keep bumps `consequent-postgres` from `^2.0.4` to `^2.1.0` and hands that pool over with `initialize({ pool })`. Today `keep/src/server.ts` calls `initialize({ connectionString })`, so consequent-postgres builds its own pool with no listener and no timeouts. With no listener, the dropped connection crashes keep. With no timeout, the first request after a restart hangs on the dead socket instead of failing in seconds.

Touches, where each came from:

| Touch | Source |
|-------|--------|
| `keep/src/lib/pg-pool.ts`, `keep/spec/behavior/pg-pool.spec.ts` | design: copies of herald's files (D-0109, `design/tech/tech-stack.md`) |
| `keep/package.json`, `keep/package-lock.json` | co-change (43% with `keep/src/server.ts`): `consequent-postgres` `^2.1.0` and `pg` |
| `keep/src/server.ts` | declared by I-0079, which names it |
| `keep/src/sync-pricing.ts`, `keep/src/report-tenant-scope.ts` | layout: the two other entry points that call `initialize({ connectionString })`, as herald's retention purge did |
| `keep/spec/integration/pg-connection-loss.integration.spec.ts` | design: I-0079 asks for a pg-connection-loss integration spec, as tower and herald have |
| `keep/TESTING.md` | co-change (57%) and layout: tower and herald record the spec there |
| `design/tech/tech-stack.md` | design: records which services use `createPgPool` |
| I-0079 and `design/issues/summary.md` | criterion 2 |

No folder touch is kept. There is no `after`: this story reads no output of an open story.

Figures:

- Forecast 35m. `flai forecast` gave 29m from 18 done remediation stories at size 14. It is raised to 35m because S-0081, the same port in herald, took 32m36s. This story also runs kluster checks for golden-path step 4c. Delivery moves by the extra 6m, to 2026-12-07T15:45:00Z.
- Cost of delay 50 USD a week, as `flai cod` works it out: 20m lost per 168h cycle, at 150 USD an hour. The input is flai's, from I-0079, and stays as it is.
- 2026-12-08T05:47:23Z: moved to in-progress: flai serve's checks of S-0101 against its kluster namespace ended failed, at the check golden-path, at commit e38c0fcba360
