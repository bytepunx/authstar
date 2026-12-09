---
id: S-0113
type: story
nature: improvement
title: The golden path fails on Postgres read timeouts in tower and keep while several story namespaces deploy and run checks at once
status: backlog
owner: bytepunx
created: 2026-12-09T05:19:52Z
updated: 2026-12-09T09:29:53Z
transitions: []
tags: [tower, keep, herald, integration]
topics: [postgres, kluster]
touches: [integration/scripts/lib.sh, scripts/golden-path-postgres-snapshot.test.sh, scripts/test.sh, system-flow.yaml, tower/src/lib/pg-pool.ts, tower/spec/behavior/pg-pool.spec.ts, tower/spec/integration/pg-stall.integration.spec.ts, keep/src/lib/pg-pool.ts, keep/spec/behavior/pg-pool.spec.ts, keep/spec/integration/pg-stall.integration.spec.ts, herald/src/lib/pg-pool.ts, herald/spec/behavior/pg-pool.spec.ts, integration/README.md, design/issues/I-0093-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: sum
  seconds: 0
  models: []
  strategic:
    - kind: planner
      seconds: 845
      estimated: true
      models:
        - model: claude-haiku-5-5
          input: 26
          output: 11125
          cache_read: 694319
          cache_write: 84031
          cost: 0.023
        - model: claude-opus-5-5
          input: 98
          output: 26038
          cache_read: 6730127
          cache_write: 126951
          cost: 3.6628
    - kind: orchestrator
      seconds: 70
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 50
          output: 405
          cache_read: 1667018
          cache_write: 225027
          cost: 2.0246
cost_of_delay:
  inputs:
    time_lost_per_cycle: 50m
    by: flai
    at: 2026-12-09T05:19:52Z
  value: 125
  by: planner-S-0113
  at: 2026-12-09T05:32:35Z
forecast:
  duration: 2h
  delivery: 2026-12-09T13:45:00Z
  basis: "flai forecast's 32m (111 s per unit, size 17) raised to 2h, since S-0101, the nearest pg remediation, took 1h31m and this story adds a diagnosis, a load probe, the operator's choice of fix, three services, and a live deploy; delivery is flai's 12:16Z, 11th in the pull order, moved out by the extra 1h28m."
  by: planner-S-0113
  at: 2026-12-09T05:32:41Z
finalized:
  by: bytepunx
  at: 2026-12-09T09:29:53Z
---
# S-0113 The golden path fails on Postgres read timeouts in tower and keep while several story namespaces deploy and run checks at once

## Goal

This story remediates [I-0093](../../../design/issues/I-0093-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md), "The golden path fails on Postgres read timeouts in tower and keep while several story namespaces deploy and run checks at once". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0093 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0093 is closed with `flai issue close I-0093 --reason` saying what fixed it

## Tasks
- T-0459 The golden path's failure diagnosis records the shared Postgres's state even when psql cannot answer
- T-0460 Measure the shared Postgres under several namespaces' load, record the cause in I-0093, and propose the fix on a thread on S-0113
- T-0461 Tower's pg pool stays within its share of the shared Postgres and rides out a short connect stall within portcullis's 15 s resolve
- T-0462 Keep's pg pool stays within its share of the shared Postgres and rides out a short connect stall within its 20 s webhook deadline
- T-0463 Herald's pg pool stays within its share of the shared Postgres
- T-0464 Show the golden path passing with another namespace's checks running, document the shared Postgres's per-namespace budget, and close I-0093

## Notes

Cost of delay inputs set by flai from I-0093. time_lost_per_cycle 50m: 25m per occurrence × 2 occurrences ÷ 1 cycle of 168h (first reported 2026-12-08T23:37:38Z, 0.2 days before this story; under one cycle counts as one).

### Planning

What is known, from I-0093, TH-0209, TH-0212, and the code:

- One Postgres, `postgresql.postgres.svc.cluster.local`, serves every story namespace. kluster's `authstar` profile installs it from `~/git/kluster/kluster-lib/addon/postgres.go`, outside this repository (`integration/README.md`), so its `max_connections`, resources, and durability settings cannot be read here.
- Tower, keep, and herald each build one pool in `src/lib/pg-pool.ts` with pg's default `max` of 10, a 2 s connect bound, and a 4 s query bound. One namespace may open about 30 connections, more while a CronJob runs. Four namespaces at once may pass Postgres's stock `max_connections` of 100.
- Nothing retries a connect or a read on the request path. Portcullis now gives tower's resolve 15 s (S-0106), and keep's webhook has 20 s, so a short stall could be ridden out within those budgets. `tower/src/lib/pg-pool.ts` still says 5 s.
- The second instance (S-0106, 01:24Z) had no other authstar namespace active, but the host ran other projects' close-outs, and Postgres took no connection for 30 s or more. Pool sizing alone would not explain that one.
- I-0093 is at 2 on main and at 4 on S-0099's branch.

So the cause is unmeasured. The tasks diagnose first, propose the fix on a thread on S-0113, and only then build it. The fix tasks are drafted for the likeliest fix inside this repository: a bounded pool per service, and a connect that rides out a short stall within its caller's budget. If the diagnosis puts the cause in kluster's Postgres addon or the host, the story's agent rewrites or cancels them after the operator chooses.

Touches, and where each came from (`flai touches suggest` listed nothing, since the story declared none):

| Touch | Source |
|-------|--------|
| `integration/scripts/lib.sh` | layout: `postgres_snapshot` and `diagnose_failure`, the golden path's failure diagnosis |
| `scripts/golden-path-postgres-snapshot.test.sh`, `scripts/test.sh`, `system-flow.yaml` | layout: the harness tier's tests sit in `scripts/*.test.sh`, listed in `scripts/test.sh` and the tier's `paths` |
| `tower/src/lib/pg-pool.ts`, `keep/src/lib/pg-pool.ts`, `herald/src/lib/pg-pool.ts` | layout: each service's pool and its bounds |
| `tower/spec/behavior/pg-pool.spec.ts`, `keep/spec/behavior/pg-pool.spec.ts`, `herald/spec/behavior/pg-pool.spec.ts` | co-change: each pool's spec |
| `tower/spec/integration/pg-stall.integration.spec.ts`, `keep/spec/integration/pg-stall.integration.spec.ts` | design: criterion 1's reproducing test, new files beside `pg-connection-loss.integration.spec.ts` |
| `integration/README.md` | design: it documents the shared Postgres |
| `design/issues/I-0093-…md`, `design/issues/summary.md` | design: criterion 2 closes I-0093 |

No folder touch, and no `after`: no story's output is read here. S-0111 also changes the pool's error path in the three services, through a consequent-postgres bump, and S-0112 is about kluster namespaces. Neither writes what this story reads, and a trial merge judges the shared files.

Figures:

- Forecast 2h, raised from flai's 32m (111 s per unit of size, size 17 from 2 criteria and 15 touches; 4m before the touches were written). S-0101, keep's pg remediation, took 1h31m of agent work, and this story spans a diagnosis, a load probe, a pause for the operator's choice, three services, and a live deploy and checks. Delivery 2026-12-09T13:45Z is flai's 12:16Z, 11th in the pull order, moved out by the extra 1h28m.
- Cost of delay 125 USD a week, as `flai cod` gives it from the inputs: 50m lost per 168h cycle at 150 USD an hour. It stands. The inputs count 2 occurrences on main. S-0099's branch counts 4, and the issue made two stories waive their live checks (TH-0209, TH-0212). The operator may raise the inputs, which are theirs.
