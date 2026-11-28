---
id: T-0232
type: task
nature: remediation
title: "An integration spec reproduces I-0051 against real Postgres: a held lock stalls resolve past 5s while /_ready answers 503 within its bound"
status: done
parent: S-0053
owner: bytepunx
created: 2026-11-28T04:45:44Z
updated: 2026-11-28T05:24:57Z
transitions:
  - to: ready
    at: 2026-11-28T05:16:31Z
    by: agent-S-0053
  - to: in-progress
    at: 2026-11-28T05:21:31Z
    by: agent-S-0053
  - to: done
    at: 2026-11-28T05:24:57Z
    by: agent-S-0053
stream: S-0053
tags: [tower, testing]
touches: [tower/spec/integration/readiness.integration.spec.ts, tower/TESTING.md]
after: [T-0229]
usage:
  source: log
  seconds: 197
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 29
      output: 188
      cache_read: 1972899
      cache_write: 27706
      cost: 0.7711
---
# T-0232 An integration spec reproduces I-0051 against real Postgres: a held lock stalls resolve past 5s while /_ready answers 503 within its bound

## Work

Add `tower/spec/integration/readiness.integration.spec.ts` in the testcontainers tier, wired as `tower/spec/integration/provisioning.integration.spec.ts` wires tower to a real Postgres.

- From a second connection, hold a lock on the identity search table that `fetchIdentity` reads (an `ACCESS EXCLUSIVE` lock in an open transaction).
- Show the stall I-0051 describes: `POST /identities/resolve` has not answered after 5 s, portcullis's `RESOLVE_TIMEOUT`.
- Show the fix: `GET /_ready` answers 503 naming `consequent` within its 2 s bound.
- Release the lock: `/_ready` answers 200 and the resolve completes.

Add the spec to `tower/TESTING.md`'s list of the integration tier, and add `/_health`, `/_ready`, and the slow-request log line to what it says tower exposes.

Waits for T-0229, whose route it calls.

## Done when

- The spec passes under `flai test` on its path, and fails against main, where `/_ready` does not exist.
- `tower/TESTING.md` lists it.

## Notes
