---
id: T-0295
type: task
nature: feature
title: chart/templates/db-init-job.yaml creates the services' databases, or with databases.create false checks them, reading admin credentials from a named Secret
status: done
parent: S-0068
owner: bytepunx
created: 2026-11-29T13:46:30Z
updated: 2026-12-03T21:02:35Z
transitions:
  - to: ready
    at: 2026-12-03T21:00:09Z
    by: agent-S-0068
  - to: in-progress
    at: 2026-12-03T21:00:09Z
    by: agent-S-0068
  - to: done
    at: 2026-12-03T21:02:35Z
    by: agent-S-0068
stream: S-0068
tags: [chart]
touches: [chart/templates/db-init-job.yaml, chart/values.yaml, chart/tests/render.test.sh, chart/tests/baseline.yaml]
usage:
  source: log
  seconds: 146
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 21
      output: 4478
      cache_read: 1713910
      cache_write: 21755
      cost: 0.5926
---
# T-0295 chart/templates/db-init-job.yaml creates the services' databases, or with databases.create false checks them, reading admin credentials from a named Secret

## Work

Write `chart/templates/db-init-job.yaml`, a `pre-install,pre-upgrade` hook Job with a `hook-weight` before the signet hook's, carried over from `integration/manifests/01-db-init-job.yaml`: one container for Postgres (tower, keep, herald) and one for ClickHouse (chronicle), each database name from values, each host from `databases.postgres.host` and `databases.clickhouse.host`, and each admin credential from keys of the Secret `databases.adminSecretRef` names, never a literal. With `databases.create: true` it creates what is missing, idempotently; with `false` it only checks and exits non-zero naming the missing database and the Secret. Extend `chart/tests/render.test.sh` to render both modes and to fail if a password value from the test's values appears in the output. It waits for nothing in this story; S-0066's render test and globals are on main through the story's `after`.

## Done when

- `flai test chart/templates/db-init-job.yaml` passes with both modes checked
- The Job runs against kluster's Postgres and ClickHouse in a scratch namespace, creating and then finding the databases, recorded in this task's Notes, or the Notes say why it could not run here

## Notes

- Run live on 2026-12-03 in kluster namespace s-0068, deployed at 528e16a. `helm template -s templates/db-init-job.yaml` rendered the Job, which was applied with `flai kluster exec S-0068`. The Secret `authstar-database-admin` held kluster's local credentials.
  - Create mode, with a scratch database `s0068_scratch` added to both lists: the Job succeeded. It found tower, keep, herald, and chronicle, and created `s0068_scratch` on Postgres and on ClickHouse.
  - Create mode again: the Job succeeded and found every database, so the run is idempotent.
  - Check mode (`databases.create=false`) with every database present: the Job succeeded.
  - Check mode with `s0068_missing` listed: the Job failed. Each container printed `database s0068_missing is missing on <host> (checked with the credentials in Secret authstar-database-admin); create it, or install with databases.create true`.
  - Afterwards `s0068_scratch`, the Jobs, and the Secret were deleted.
