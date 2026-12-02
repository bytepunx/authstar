---
id: T-0295
type: task
nature: feature
title: chart/templates/db-init-job.yaml creates the services' databases, or with databases.create false checks them, reading admin credentials from a named Secret
status: backlog
parent: S-0068
owner: bytepunx
created: 2026-11-29T13:46:30Z
updated: 2026-11-29T13:46:30Z
transitions: []
stream: S-0068
tags: [chart]
touches: [chart/templates/db-init-job.yaml, chart/values.yaml, chart/tests/render.test.sh]
---
# T-0295 chart/templates/db-init-job.yaml creates the services' databases, or with databases.create false checks them, reading admin credentials from a named Secret

## Work

Write `chart/templates/db-init-job.yaml`, a `pre-install,pre-upgrade` hook Job with a `hook-weight` before the signet hook's, carried over from `integration/manifests/01-db-init-job.yaml`: one container for Postgres (tower, keep, herald) and one for ClickHouse (chronicle), each database name from values, each host from `databases.postgres.host` and `databases.clickhouse.host`, and each admin credential from keys of the Secret `databases.adminSecretRef` names, never a literal. With `databases.create: true` it creates what is missing, idempotently; with `false` it only checks and exits non-zero naming the missing database and the Secret. Extend `chart/tests/render.test.sh` to render both modes and to fail if a password value from the test's values appears in the output. It waits for nothing in this story; S-0066's render test and globals are on main through the story's `after`.

## Done when

- `flai test chart/templates/db-init-job.yaml` passes with both modes checked
- The Job runs against kluster's Postgres and ClickHouse in a scratch namespace, creating and then finding the databases, recorded in this task's Notes, or the Notes say why it could not run here

## Notes
