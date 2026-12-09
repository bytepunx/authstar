---
id: T-0458
type: task
nature: remediation
title: A Postgres snapshot that times out says it got no answer within its bound
status: done
parent: S-0106
owner: alex
created: 2026-12-09T01:27:32Z
updated: 2026-12-09T01:28:39Z
transitions:
  - to: ready
    at: 2026-12-09T01:28:28Z
    by: agent-S-0106
  - to: in-progress
    at: 2026-12-09T01:28:28Z
    by: agent-S-0106
  - to: done
    at: 2026-12-09T01:28:39Z
    by: agent-S-0106
stream: S-0106
tags: []
touches: [integration/scripts/lib.sh, integration/README.md]
usage:
  source: log
  seconds: 11
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 5
      output: 1256
      cache_read: 418489
      cache_write: 5762
      cost: 0.1489
---
# T-0458 A Postgres snapshot that times out says it got no answer within its bound

## Work

TH-0210's checks run at eec0509 failed the login: tower could not connect to Postgres within its 2 s bound, and the snapshot T-0454 added then printed `could not take a Postgres snapshot ...:` with an empty reason. `timeout 30` had killed its psql, which printed nothing. A snapshot that gets no answer is itself the finding, that Postgres stalled, so it says so.

- In `postgres_snapshot` in `integration/scripts/lib.sh`, when `timeout` ends the snapshot (exit 124), print that Postgres gave no answer within 30 s; otherwise print the last line of the output as now.
- Say so in `integration/README.md`'s "What a failed wait or login prints".

It waits for no task: T-0454 to T-0457 are done.

## Done when

- A snapshot whose kubectl or psql is killed by its bound prints a line naming the bound, shown once against a stubbed `kubectl` that sleeps.
- `flai test` on the paths it changed passes.

## Notes
