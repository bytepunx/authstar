---
id: S-0068
type: story
nature: feature
title: The chart initialises or checks the services' databases and runs keep's pricing sync and herald's retention purge as CronJobs
status: in-progress
parent: E-0007
owner: bytepunx
created: 2026-11-29T13:39:35Z
updated: 2026-12-03T21:08:09Z
transitions:
  - to: ready
    at: 2026-12-02T19:09:15Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-03T20:59:10Z
    by: agent-S-0068
tags: [chart]
topics: [release, helm, database]
touches: [chart/templates/db-init-job.yaml, chart/templates/keep/pricing-sync-cronjob.yaml, chart/templates/herald/retention-purge-cronjob.yaml, chart/values.yaml, chart/README.md, chart/tests/render.test.sh, chart/tests/baseline.yaml, design/system/overview.md]
after: [S-0066]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 413
  estimated: true
  priced_by: estimate
  turns:
    - day: 2026-12-03
      work: 26
  models:
    - model: claude-opus-5-5
      input: 122
      output: 904
      cache_read: 7637126
      cache_write: 208963
      cost: 3.0589
  strategic:
    - kind: orchestrator
      seconds: 14
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 7
          output: 45
          cache_read: 218817
          cache_write: 33442
          cost: 0.2683
cost_of_delay:
  value: 31.03
  by: planner-E-0007
  at: 2026-11-29T13:43:21Z
forecast:
  duration: 45m
  delivery: 2026-12-04T11:09:00Z
  basis: "Its own forecast of 45m; 1st in the pull order with an in-progress limit of 2, with nothing ahead of it."
  by: flai
  at: 2026-12-03T20:59:05Z
finalized:
  by: bytepunx
  at: 2026-12-02T18:53:57Z
---
# S-0068 The chart initialises or checks the services' databases and runs keep's pricing sync and herald's retention purge as CronJobs

## Goal

Installing the chart leaves tower, keep, and herald their Postgres databases and chronicle its ClickHouse database, and schedules keep's pricing sync and herald's retention purge, as `integration/manifests/01-db-init-job.yaml`, `11-keep-pricing-sync-cronjob.yaml`, and `12-herald-retention-purge-cronjob.yaml` do for the harness today. The chart templates none of the three, so a consumer installing it gets services whose databases may not exist and two jobs that never run.

## Acceptance criteria
- [x] `chart/templates/db-init-job.yaml` is a `pre-install,pre-upgrade` hook Job that creates each database the services' config names when it is missing, idempotently, reading the Postgres and ClickHouse hosts from values and their admin credentials from a Secret the operator names, never from a value in `values.yaml`
- [x] With `databases.create: false` the same Job only checks that each database exists and fails, naming the missing database and the Secret it used, so a consumer whose databases are made by someone else gets a loud failure, not a crash-looping service
- [x] `chart/templates/keep/pricing-sync-cronjob.yaml` and `chart/templates/herald/retention-purge-cronjob.yaml` render the schedule, time zone, command, service account, and signet environment the integration manifests give them, from the global values S-0066 adds and each service's image, and each can be turned off in values
- [x] `chart/README.md` lists the three, their values, and the Secret the database Job reads
- [x] `chart/tests/render.test.sh` renders the chart and checks each of the three, both settings of `databases.create`, and that no credential appears in the rendered manifests

## Tasks
- T-0295 chart/templates/db-init-job.yaml creates the services' databases, or with databases.create false checks them, reading admin credentials from a named Secret
- T-0296 The chart schedules keep's pricing sync and herald's retention purge as CronJobs from the global signet values, each switchable
- T-0297 chart/README.md lists the database Job, its Secret and modes, and the two CronJobs with their values

## Notes

- The harness's db-init Job hard-codes the Postgres password `postgres` and ClickHouse `default:clickhouse`, which work only against kluster; the chart takes them from a Secret instead.
- Chronicle creates its own tables (`CREATE TABLE IF NOT EXISTS`), so only its database is made.

### Planning

`after` S-0066: the CronJobs' signet environment reads the `global` values (trust domain, signet namespace and addresses) S-0066 adds, and the checks extend the `chart/tests/render.test.sh` and `chart` test tier S-0066 writes.

Touches, each a file:

| Touch | Source | Why |
|-------|--------|-----|
| `chart/templates/db-init-job.yaml` | design (criteria 1, 2) | From `integration/manifests/01-db-init-job.yaml` |
| `chart/templates/keep/pricing-sync-cronjob.yaml`, `chart/templates/herald/retention-purge-cronjob.yaml` | design (criterion 3) | From the two integration CronJob manifests, beside each service's templates |
| `chart/values.yaml` | layout | `databases.*` and each CronJob's switch and schedule |
| `chart/README.md` | design (criterion 4) | Lists them |
| `chart/tests/render.test.sh` | layout (criterion 5) | Extends S-0066's render test |

`flai touches suggest` lists `chart/templates/chronicle/deployment.yaml` and an archived chart story, each from 2 commits; neither changes here. The integration manifests stay: S-0072 deletes them once the harness installs the chart. No folder touch.

Forecast: `flai forecast` gave 29m (154 s per unit of size over 13 done feature stories, size 11). Raised to 45m: the check-only mode is new behaviour with its own failure path, and the test must show no credential in either mode. Delivery 2026-11-30T09:54:00Z is flai's, moved by the 16m added.

Cost of delay: `flai cod` gives 31.03 USD a week, this story's share (45m of 14h30m) of E-0007's 600 USD a week from the operator's 4h-a-week input. It stands.
