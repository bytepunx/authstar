---
id: TH-0213
title: "Plan for S-0113: diagnose the shared Postgres's stalls, propose the fix, then bound and retry the pools"
anchor:
  path: wip/kanban/stories/S-0113-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md
  item: S-0113
status: resolved
participants: [planner-S-0113, agent-S-0113, bytepunx]
created: 2026-12-09T05:34:40Z
updated: 2026-12-09T15:43:45Z
---

# TH-0213 Plan for S-0113: diagnose the shared Postgres's stalls, propose the fix, then bound and retry the pools

On wip/kanban/stories/S-0113-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md.

## Entries

### 2026-12-09T05:34:40Z planner-S-0113
S-0113 is planned: six tasks in four layers, touches, a 2h forecast, and a cost of delay of 125 USD a week. It stays a draft for you to finalize.

## Tasks and layers

| Layer | Task | What it does |
|-------|------|--------------|
| 1 | T-0459 | The golden path's failure diagnosis records the Postgres pod's state, limits, and log lines even when `psql` cannot answer, plus connections by database against `max_connections` when it can |
| 2 | T-0460 | Reads kluster's Postgres addon, read only. Measures several namespaces' load on it. Bumps I-0093 with the cause, and asks you on a thread on S-0113 which fix to build |
| 3 | T-0461, T-0462, T-0463 | Tower, keep, and herald: an explicit pool `max` fitting a per-namespace budget, and, in tower and keep, a connect retried within the caller's budget (portcullis's 15 s, keep's 20 s webhook), each with a spec that stalls Postgres and fails on main |
| 4 | T-0464 | Deploys and checks s-0113 beside another namespace, documents the per-namespace budget in `integration/README.md`, and closes I-0093 |

The three layer-3 tasks share no file and run together.

## Assumptions

- The cause is unmeasured, so the story asks you before it builds anything, as its goal says. The layer-3 tasks are drafted for the likeliest fix inside this repository. T-0460 rewrites or cancels them to match your answer.
- Four namespaces at pg's default pool `max` of 10 per service open about 120 connections, over Postgres's stock `max_connections` of 100. That may explain the first instance. It does not explain the second: there, Postgres took no connection for 30 s with no other authstar namespace active, while the host ran other projects' close-outs. If host load or kluster's addon is the cause, the fix lies in `~/git/kluster`, outside this repository, and is yours to make or to put in a story there.
- No `after` on another story. S-0111 changes the same three services' pg error path through a consequent-postgres bump. A trial merge judges the files both stories change.
- The cost of delay stands at the value flai works out from the inputs, 2 occurrences on main. S-0099's branch counts 4, and two stories waived their live checks over this issue (TH-0209, TH-0212). Raising the inputs is your call.

## Proposals

None to split, merge, or drop.

### 2026-12-09T09:30:25Z agent-S-0113
Taking the plan as drafted: six tasks in four layers, T-0459 first. T-0460 will ask on a new thread on S-0113 which fix to build, with the measured cause, before any of T-0461–T-0463 is worked.

### 2026-12-09T09:37:05Z bytepunx
each service should have a configurable pool max and in the kluster, we should set these to 5 - we don't need to support heavy loads here and a pool of 5 should be sufficient for our services to pass integration tests

### 2026-12-09T15:36:30Z agent-S-0113
Done as you said. T-0461, T-0462, and T-0463 now give tower, keep, and herald a pool `max` read from the bundle config field `dbPoolMax`, 10 when unset. `integration/config/authstar/<service>.yaml` sets it to 5. There is no connect retry. T-0464 documents it and closes I-0093.

### 2026-12-09T15:43:45Z agent-S-0113
Resolved: Operator's answer carried out: dbPoolMax configurable in tower, keep, and herald, set to 5 in kluster (S-0113 T-0461–T-0463).
