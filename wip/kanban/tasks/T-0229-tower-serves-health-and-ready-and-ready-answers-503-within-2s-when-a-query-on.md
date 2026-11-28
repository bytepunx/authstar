---
id: T-0229
type: task
nature: remediation
title: Tower serves /_health and /_ready, and /_ready answers 503 within 2s when a query on the tables resolve reads does not finish
status: done
parent: S-0053
owner: bytepunx
created: 2026-11-28T04:45:25Z
updated: 2026-11-28T05:21:06Z
transitions:
  - to: ready
    at: 2026-11-28T05:16:31Z
    by: agent-S-0053
  - to: in-progress
    at: 2026-11-28T05:16:31Z
    by: agent-S-0053
  - to: done
    at: 2026-11-28T05:21:06Z
    by: agent-S-0053
stream: S-0053
tags: [tower]
touches: [tower/src/lib/readiness.ts, tower/src/routes/health.ts, tower/src/lib/build-app.ts, tower/src/server.ts, tower/spec/behavior/health.spec.ts]
usage:
  source: log
  seconds: 275
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 54
      output: 439
      cache_read: 3772335
      cache_write: 53687
      cost: 1.4747
---
# T-0229 Tower serves /_health and /_ready, and /_ready answers 503 within 2s when a query on the tables resolve reads does not finish

## Work

Tower has no `/_health` or `/_ready` route, and its probes are TCP checks on 8080 (`integration/manifests/10-tower.yaml`). So after the post-provisioning restart in I-0051, the golden path's `pods_ready` (`integration/scripts/lib.sh`) passed while tower's database calls stalled for about 20 s, and the first `POST /identities/resolve` outlasted portcullis's 5 s `RESOLVE_TIMEOUT` (`portcullis/crates/authstar-middleware/src/identities.rs`). `telemetry.md` asks every service for both routes.

Add `tower/src/lib/readiness.ts`, exporting a readiness check built from named dependency checks, each bounded by a timeout (2 s, a named constant with a comment saying it is under portcullis's 5 s):

- `consequent`: a query through `consequent-postgres`'s own pool, the one `initialize()` returns as `client(op)` in `tower/src/server.ts`, that reads the identity search table `fetchIdentity` reads in `tower/src/routes/identities.ts`, so that a lock or a stall on that table shows, not only a dead server.
- `contacts`: a `SELECT 1` on tower's own pool.

A check that throws or does not finish within its timeout fails, and the result names it.

Add `tower/src/routes/health.ts`, registered in `tower/src/lib/build-app.ts` with the check passed in through `buildApp`'s options:

- `GET /_health` answers 200 and touches no data store.
- `GET /_ready` answers 200 when every check passes, else 503 with the names of the checks that failed. Neither route needs a client certificate or a SPIFFE peer.

Wire the two checks in `tower/src/server.ts`. Cover the routes in `tower/spec/behavior/health.spec.ts` with fake checks: a passing one, one that rejects, and one that never settles, which must answer 503 within the bound. This task waits for none.

## Done when

- `GET /_health` and `GET /_ready` answer as above, with no client certificate.
- `tower/spec/behavior/health.spec.ts` passes under `flai test` on the task's paths.

## Notes
