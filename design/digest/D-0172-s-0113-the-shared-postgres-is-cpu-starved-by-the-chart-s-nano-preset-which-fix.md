---
id: D-0172
title: "S-0113: the shared Postgres is CPU-starved by the chart's nano preset; which fix to build: why does kluster control the size of the postgres instance used in authstar's setup and configuration in its…"
kind: answer
sources: [TH-0214, S-0113, I-0093]
topics: [postgres, kluster, chart, integration]
paths: [integration/values/kluster.yaml, integration/README.md, chart/README.md, design/issues/I-0093-the-golden-path-fails-on-postgres-read-timeouts-in-tower-and-keep-while-several.md]
date: 2026-12-09
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0172 S-0113: the shared Postgres is CPU-starved by the chart's nano preset; which fix to build: why does kluster control the size of the postgres instance used in authstar's setup and configuration in its…

The dev cluster's shared Postgres is sized by kluster's Postgres addon, not by authstar. authstar's chart installs no Postgres, and authstar has no setting for its size. Resizing it means changing kluster's addon, or moving the dev Postgres under authstar's control, which would need an ADR and a story of its own.

S-0113's agent found I-0093's cause in the addon: it passes the bitnami chart no resources, so the chart's `nano` preset applies, 150m CPU and 192Mi limits. Its first recommendation on TH-0214 was to fix the addon in kluster. The operator, bytepunx, answered at 2026-12-09T15:34:44Z:

```text
why does kluster control the size of the postgres instance used in authstar's setup and configuration in its own chart?
```

The agent replied: "Because authstar's chart treats Postgres as a prerequisite it never installs, and kluster's `authstar` profile is what installs it for the dev cluster." `chart/README.md` says the chart "does not install Postgres or ClickHouse"; its database Job only creates each service's database on the server `databases.postgres.host` names, which `integration/values/kluster.yaml` points at kluster's. ADR-0005 put the local cluster's shared infrastructure in kluster, and ADR-0104 records that kluster installs Postgres as its own addon.

The agent resolved the thread: "Fix built per TH-0213 (dbPoolMax 5). Resizing kluster's Postgres, or moving it under authstar, is a separate decision for the operator." S-0113's narrative records: "The CPU-starved Postgres stays kluster's." The fix built is D-0171.

So a story whose cause is the dev Postgres's size does not change it on its branch and does not assume authstar can: it asks the operator, naming the kluster addon as where the size is set.

Source: TH-0214, S-0113 (`wip/archive/agents/S-0113.md` § Decisions), I-0093.
