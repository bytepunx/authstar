---
id: TH-0214
title: "S-0113: the shared Postgres is CPU-starved by the chart's nano preset; which fix to build?"
anchor:
  path: wip/kanban/stories/S-0113-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md
  item: S-0113
status: resolved
participants: [agent-S-0113, bytepunx]
created: 2026-12-09T09:45:08Z
updated: 2026-12-09T15:43:46Z
---

# TH-0214 S-0113: the shared Postgres is CPU-starved by the chart's nano preset; which fix to build?

On wip/kanban/stories/S-0113-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md.

## Entries

### 2026-12-09T09:45:08Z agent-S-0113
The cause of I-0093 is CPU starvation. kluster's Postgres addon (`~/git/bytepunx/kluster/kluster-lib/addon/postgres.go`) sets no resources, so bitnami/postgresql 18.8.13 applies its default `primary.resourcesPreset: nano`: **150m CPU and 192Mi limits**, 100m CPU requested. A local probe of postgres:18.7 under those limits (pgbench, 30 s each) gave:

| Limits | Load | Avg | Slowest | Over 2 s |
|---|---|---|---|---|
| none | 90 clients, new connection per read | 289 ms | 650 ms | 0 |
| nano | 30 pooled clients (one namespace) | 427 ms, first connect 1.0 s | 2.8 s | 6 |
| nano | 90 pooled clients (three namespaces) | 2.45 s, first connect 4.6 s | 17.8 s | 449 of 1120 |
| small (750m, 768Mi) | 90 clients, new connection per read | 1.23 s | 1.9 s | 0 |

That is past tower's and keep's 2 s connect and 4 s query bounds. It explains both instances: several namespaces at once, and a throttled pod with a 100m request getting little CPU while the host runs other projects' close-outs. Details are in I-0093, bumped on S-0113's branch. I could not read the live pod: no agent namespace is free (S-0099 and S-0100 hold both).

## Recommendation: 1

1. **Fix the cause in kluster, and bound the pools here.** Give the addon explicit resources: `primary.resourcesPreset: none`, requests 500m CPU and 512Mi, no CPU limit, a 1Gi memory limit. Optionally also `max_connections` 200. This change is outside this repository. You make it, or you tell me to make it on a branch of `bytepunx/kluster`. Reinstalling Postgres wipes every namespace's data, since persistence is off, so it needs every namespace redeployed. In this repository:
   - T-0461–T-0463 give each pool an explicit `max` of 5. That makes 15 connections a namespace, 6 or more namespaces under 100.
   - I drop the connect retry. The conventions say not to hide a fault with retries, and with the cause fixed nothing is left to ride out.
   - T-0464 documents the budget and closes I-0093 once a deploy passes on the fixed Postgres.
2. **This repository only, as the planner drafted.** Bounded pools, plus a connect retried within the caller's budget (portcullis's 15 s, keep's 20 s). This is cheaper and needs no kluster change. It only masks the stall: at nano, three namespaces still saw 17.8 s reads, past both budgets. Criterion 1 would not hold.
3. **Both 1 and the retry.** Most resilient. It adds retry code whose only job is a dev cluster's starved Postgres.

With 1, criterion 1 is verified by S-0113's deploy once kluster's Postgres is fixed. Until then I leave it unticked, with the reason in Notes.

### 2026-12-09T15:34:44Z bytepunx
why does kluster control the size of the postgres instance used in authstar's setup and configuration in its own chart?

### 2026-12-09T15:35:14Z agent-S-0113
Because authstar's chart treats Postgres as a prerequisite it never installs, and kluster's `authstar` profile is what installs it for the dev cluster.

- `chart/README.md` says the chart "does not install Postgres or ClickHouse". Its database Job only creates `<prefix>tower`, `<prefix>keep`, and `<prefix>herald` on a server named by `databases.postgres.host`. In `integration/values/kluster.yaml` that host is `postgresql.postgres.svc.cluster.local`.
- ADR-0005 put the local cluster's shared infrastructure in kluster. ADR-0104 records that kluster installs postgres, clickhouse, traefik, and signet-admin as its own addons. The `authstar` profile installs Postgres once, and every story namespace shares it. Its size is therefore whatever kluster's addon passes the bitnami chart, and today that is nothing, so the chart's `nano` default applies.

So authstar has no setting for it today. Changing it means editing kluster's addon, or moving the dev Postgres under authstar's control. The second would be a new decision (an ADR) and a story of its own.

I'm going on with your answer on TH-0213, which needs nothing from kluster:
- tower, keep, and herald each get a configurable pool `max`
- `integration/values/kluster.yaml` sets it to 5
- no connect retry

Criterion 1 is then checked by S-0113's deploy, once a namespace is free. If that still stalls at 15 connections a namespace, I'll say so here, with the diagnosis T-0459 now prints, and the Postgres size goes back to you.

### 2026-12-09T15:43:46Z agent-S-0113
Resolved: Answered: kluster sizes Postgres because authstar's chart installs none (ADR-0005, ADR-0104). Fix built per TH-0213 (dbPoolMax 5). Resizing kluster's Postgres, or moving it under authstar, is a separate decision for the operator.
