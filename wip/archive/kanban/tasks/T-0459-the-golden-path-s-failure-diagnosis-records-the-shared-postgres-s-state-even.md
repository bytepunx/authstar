---
id: T-0459
type: task
nature: improvement
title: The golden path's failure diagnosis records the shared Postgres's state even when psql cannot answer
status: done
parent: S-0113
owner: bytepunx
created: 2026-12-09T05:32:55Z
updated: 2026-12-09T09:34:27Z
transitions:
  - to: ready
    at: 2026-12-09T09:30:20Z
    by: agent-S-0113
  - to: in-progress
    at: 2026-12-09T09:30:20Z
    by: agent-S-0113
  - to: done
    at: 2026-12-09T09:34:27Z
    by: agent-S-0113
stream: S-0113
tags: [integration]
touches: [integration/scripts/lib.sh, scripts/golden-path-postgres-snapshot.test.sh, scripts/test.sh, system-flow.yaml, integration/README.md]
usage:
  source: log
  seconds: 247
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 24
      output: 6032
      cache_read: 2348940
      cache_write: 54857
      cost: 1.0166
---
# T-0459 The golden path's failure diagnosis records the shared Postgres's state even when psql cannot answer

## Work

I-0093's second instance could not say why Postgres took no connection for 30 s: the snapshot in `integration/scripts/lib.sh` (`postgres_snapshot`) runs `psql` and got no answer. Make `diagnose_failure` record what the cluster can tell without `psql` too, so the next failure names its cause.

- Before `psql`, record the `postgresql` StatefulSet's pod in namespace `postgres`: its phase, restarts, last termination reason, its resource requests and limits, and its last 50 log lines. Use only what the story agent's ServiceAccount may read there; say so in the output when a read is refused.
- When `psql` answers, add the connection count by database and state from `pg_stat_activity`, against `max_connections`, and the longest-running query's age.
- Keep each call bounded, as the 30 s bound and `PGCONNECT_TIMEOUT` do now.
- Test the new output with the cluster commands stubbed, in `scripts/golden-path-postgres-snapshot.test.sh`, listed in `scripts/test.sh` and in the `harness` tier's `paths` in `system-flow.yaml`.

It waits for no task: it is the first layer.

## Done when

- A failed golden-path step prints the Postgres pod's state and log lines, and the connection counts when `psql` answers.
- `flai test integration/scripts/lib.sh scripts/golden-path-postgres-snapshot.test.sh` passes.

## Notes
