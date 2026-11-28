---
id: T-0231
type: task
nature: remediation
title: Tower logs a request slower than 2s with a timed readiness check, so the next stall shows whether Postgres or tower waited
status: done
parent: S-0053
owner: bytepunx
created: 2026-11-28T04:45:39Z
updated: 2026-11-28T05:24:52Z
transitions:
  - to: ready
    at: 2026-11-28T05:16:31Z
    by: agent-S-0053
  - to: in-progress
    at: 2026-11-28T05:21:31Z
    by: agent-S-0053
  - to: done
    at: 2026-11-28T05:24:52Z
    by: agent-S-0053
stream: S-0053
tags: [tower]
touches: [tower/src/lib/slow-request-log.ts, tower/spec/behavior/slow-request-log.spec.ts, tower/src/lib/build-app.ts]
after: [T-0229]
usage:
  source: log
  seconds: 201
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 16
      output: 3244
      cache_read: 1284871
      cache_write: 14164
      cost: 0.4233
---
# T-0231 Tower logs a request slower than 2s with a timed readiness check, so the next stall shows whether Postgres or tower waited

## Work

I-0051's cause is unknown: tower's log shows only that `POST /identities/resolve` never completed and the next request took 17.3 s, and the flai-agent account cannot read the shared Postgres pod.

Add `tower/src/lib/slow-request-log.ts`, a Fastify `onResponse` hook, registered in `tower/src/lib/build-app.ts`, and a timer for a request still open after 2 s. Either logs at `warn`, once per request, the route, the elapsed time, and the result and duration of a run of T-0229's readiness check made then, so that the next instance says whether a query on the identity search table and a `SELECT 1` answered quickly while the request waited. Log no body, header, or identifier (`logging.md`).

Cover it in `tower/spec/behavior/slow-request-log.spec.ts` with a fake clock or a short threshold: a fast request logs nothing; a slow one logs once, with the check's result.

Waits for T-0229, whose readiness check it runs and whose `build-app.ts` change it follows.

## Done when

- A request over the threshold logs one `warn` line with the check's result; a fast one logs none.
- `tower/spec/behavior/slow-request-log.spec.ts` passes under `flai test` on the task's paths.

## Notes
