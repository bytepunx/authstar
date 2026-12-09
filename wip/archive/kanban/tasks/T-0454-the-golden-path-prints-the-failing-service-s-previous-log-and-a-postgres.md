---
id: T-0454
type: task
nature: remediation
title: The golden path prints the failing service's previous log and a Postgres snapshot when a restart wait or the login fails
status: done
parent: S-0106
owner: bytepunx
created: 2026-12-09T00:19:18Z
updated: 2026-12-09T00:55:27Z
transitions:
  - to: ready
    at: 2026-12-09T00:48:59Z
    by: agent-S-0106
  - to: in-progress
    at: 2026-12-09T00:49:00Z
    by: agent-S-0106
  - to: done
    at: 2026-12-09T00:55:27Z
    by: agent-S-0106
stream: S-0106
tags: [integration]
touches: [integration/scripts/lib.sh, integration/scripts/scenario-golden-path.sh, integration/README.md]
usage:
  source: log
  seconds: 387
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 35
      output: 8220
      cache_read: 2739716
      cache_write: 37722
      cost: 0.9749
---
# T-0454 The golden path prints the failing service's previous log and a Postgres snapshot when a restart wait or the login fails

## Work

I-0084's cause cannot be measured: when the login or herald's restart wait failed, nothing recorded whether the shared Postgres stalled, and the story agent's ServiceAccount cannot read the Postgres pod (I-0093).

- In `integration/scripts/lib.sh`, add a helper that prints, for a named service, the last lines of `kubectl logs --previous` (or `kubectl logs` when there is no previous container) and a Postgres snapshot taken with the `psql` access the scenario already uses: `max_connections`, connections per database and state, sessions waiting on a lock and what holds it, and the longest-running active queries.
- Call it from `wait_for_signet_restart`'s failure paths and from the login step's failure in `integration/scripts/scenario-golden-path.sh`, before the step fails.
- Say what it prints under "Waiting for the restarts the golden path sets off" in `integration/README.md`.

It waits for no task: it changes only the golden path's scripts and their doc.

## Done when

- A restart wait or login that fails prints the service's log tail and the Postgres snapshot, shown once by forcing a failure against a story namespace.
- The snapshot never prints a secret: connection strings and passwords are left out.
- `flai test` on the paths it changed passes.

## Notes
