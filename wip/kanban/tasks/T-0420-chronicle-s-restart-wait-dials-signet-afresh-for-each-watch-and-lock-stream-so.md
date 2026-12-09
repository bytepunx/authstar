---
id: T-0420
type: task
nature: improvement
title: Chronicle's restart wait dials signet afresh for each watch and lock stream, so it reaches signet after the startup SVID expires
status: done
parent: S-0099
owner: bytepunx
created: 2026-12-07T01:35:46Z
updated: 2026-12-09T00:00:03Z
transitions:
  - to: ready
    at: 2026-12-08T23:57:28Z
    by: agent-S-0099
  - to: in-progress
    at: 2026-12-08T23:57:28Z
    by: agent-S-0099
  - to: done
    at: 2026-12-09T00:00:03Z
    by: agent-S-0099
stream: S-0099
tags: [chronicle, signet]
touches: [chronicle/src/lib/signet-restart-client.ts, chronicle/spec/behavior/signet-restart-client.spec.ts, chronicle/src/server.ts, chronicle/TESTING.md]
usage:
  source: log
  seconds: 155
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 18
      output: 3425
      cache_read: 1776391
      cache_write: 27362
      cost: 0.6335
---
# T-0420 Chronicle's restart wait dials signet afresh for each watch and lock stream, so it reaches signet after the startup SVID expires

## Work

`chronicle/src/server.ts` dials `dialWorkload` once at startup and passes `signet.workload.client` to `waitForRestart`. `@bytepunx/signet-client` 0.9.0 fetches one SVID per dial and holds it as static PEM, with no rotation. `waitForRestart` reopens its `watchServiceBundle` stream on that client after an error, and `acquireLock` opens `acquireRestartLock` on it. After the SVID expires, a reconnect presents an expired certificate. The watch loop retries it forever and never reports the error, so a bundle change starts no restart. T-0417 has the same change for tower, with the evidence.

1. Write `chronicle/spec/behavior/signet-restart-client.spec.ts` first. It drives the real `waitForRestart` with a fake dial whose clients' streams fail with "bad certificate" once that dial is marked expired. It shows that the startup client alone never resolves the wait after the expiry. Then it asserts that the new module's client resolves it with the restart lock.
2. Add `chronicle/src/lib/signet-restart-client.ts`, whose `watchServiceBundle` and `acquireRestartLock` each dial `dialWorkload` afresh and close that dial when the stream ends or on abort. Take the dial as a parameter.
3. In `chronicle/src/server.ts`, pass that client to `waitForRestart` in place of `signet.workload.client`. Close the startup dial once nothing else uses it.
4. In `chronicle/TESTING.md`, record the finding and the new spec.

This task waits for no other: it shares no file with the tower, keep, and herald tasks.

## Done when

- [ ] `chronicle/spec/behavior/signet-restart-client.spec.ts` fails against the startup client and passes through `signet-restart-client.ts`
- [ ] `chronicle/src/server.ts` waits for restarts through the new client
- [ ] `chronicle/TESTING.md` records the finding
- [ ] chronicle's behavior tier passes with `flai test chronicle/src/server.ts chronicle/src/lib/signet-restart-client.ts`

## Notes

Drafted by planner-S-0099. Keep the module's shape the same as T-0417's, so the four services read alike.
