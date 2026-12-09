---
id: T-0419
type: task
nature: improvement
title: Herald's restart wait dials signet afresh for each watch and lock stream, so it reaches signet after the startup SVID expires
status: done
parent: S-0099
owner: bytepunx
created: 2026-12-07T01:35:39Z
updated: 2026-12-09T00:00:01Z
transitions:
  - to: ready
    at: 2026-12-08T23:57:28Z
    by: agent-S-0099
  - to: in-progress
    at: 2026-12-08T23:57:28Z
    by: agent-S-0099
  - to: done
    at: 2026-12-09T00:00:01Z
    by: agent-S-0099
stream: S-0099
tags: [herald, signet]
touches: [herald/src/lib/signet-restart-client.ts, herald/spec/behavior/signet-restart-client.spec.ts, herald/src/server.ts, herald/TESTING.md]
usage:
  source: log
  seconds: 153
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 11
      output: 2045
      cache_read: 1060734
      cache_write: 16339
      cost: 0.3783
---
# T-0419 Herald's restart wait dials signet afresh for each watch and lock stream, so it reaches signet after the startup SVID expires

## Work

`herald/src/server.ts` dials `dialWorkload` once at startup and passes `workload.client` to `waitForRestart`. `@bytepunx/signet-client` 0.9.0 fetches one SVID per dial and holds it as static PEM, with no rotation. `waitForRestart` reopens its `watchServiceBundle` stream on that client after an error, and `acquireLock` opens `acquireRestartLock` on it. After the SVID expires, a reconnect presents an expired certificate. The watch loop retries it forever and never reports the error, so a bundle change starts no restart. T-0417 has the same change for tower, with the evidence.

1. Write `herald/spec/behavior/signet-restart-client.spec.ts` first. It drives the real `waitForRestart` with a fake dial whose clients' streams fail with "bad certificate" once that dial is marked expired. It shows that the startup client alone never resolves the wait after the expiry. Then it asserts that the new module's client resolves it with the restart lock.
2. Add `herald/src/lib/signet-restart-client.ts`, whose `watchServiceBundle` and `acquireRestartLock` each dial `dialWorkload` afresh and close that dial when the stream ends or on abort. Take the dial as a parameter.
3. In `herald/src/server.ts`, pass that client to `waitForRestart` in place of `workload.client`. Close the startup dial once nothing else uses it. `herald/src/purge-retention.ts` dials per run and does not poll, so it stays as it is.
4. In `herald/TESTING.md`, record the finding and the new spec.

This task waits for no other: it shares no file with the tower, keep, and chronicle tasks.

## Done when

- [ ] `herald/spec/behavior/signet-restart-client.spec.ts` fails against the startup client and passes through `signet-restart-client.ts`
- [ ] `herald/src/server.ts` waits for restarts through the new client
- [ ] `herald/TESTING.md` records the finding
- [ ] herald's behavior tier passes with `flai test herald/src/server.ts herald/src/lib/signet-restart-client.ts`

## Notes

Drafted by planner-S-0099. Keep the module's shape the same as T-0417's, so the four services read alike.
