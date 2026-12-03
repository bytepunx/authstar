---
id: T-0330
type: task
nature: feature
title: The install guide's prerequisites name the proven chart and app versions of SPIRE, Dex, Postgres, RabbitMQ, and ClickHouse
status: done
parent: S-0073
owner: alex
created: 2026-12-03T22:59:47Z
updated: 2026-12-03T23:00:03Z
transitions:
  - to: ready
    at: 2026-12-03T22:59:50Z
    by: agent-S-0073
  - to: in-progress
    at: 2026-12-03T22:59:50Z
    by: agent-S-0073
  - to: done
    at: 2026-12-03T23:00:03Z
    by: agent-S-0073
stream: S-0073
tags: []
touches: [docs/operators/install.md]
usage:
  source: log
  seconds: 13
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 11
      output: 3123
      cache_read: 1042305
      cache_write: 11408
      cost: 0.3482
---

# T-0330 The install guide's prerequisites name the proven chart and app versions of SPIRE, Dex, Postgres, RabbitMQ, and ClickHouse

## Work

TH-0138 sent S-0073 back for criterion 1: the prerequisites table gave no version for SPIRE or the identity provider. Read kluster's chart pin file (`~/.config/kluster/chart-versions.yaml`, written before the authstar-integration cluster was made), take each pinned chart's `appVersion` with `helm show chart`, and write the chart and app versions of SPIRE, Dex, Postgres, RabbitMQ, and ClickHouse into the table in `docs/operators/install.md`, saying where they come from. It waits for nothing: the other tasks are done.

## Done when

- Every prerequisite row names a chart version and an app version it was proven with
- The markdown lint passes on the file

## Notes

RabbitMQ 4.1.3 and ClickHouse 25.7.5 from the pins match what the cluster reported on 2026-12-03, which ties the pin file to this cluster.
