---
id: T-0418
type: task
nature: improvement
title: Keep's restart wait dials signet afresh for each watch and lock stream, so it reaches signet after the startup SVID expires
status: backlog
parent: S-0099
owner: bytepunx
created: 2026-12-07T01:35:32Z
updated: 2026-12-07T01:35:32Z
transitions: []
stream: S-0099
tags: [keep, signet]
touches: [keep/src/lib/signet-restart-client.ts, keep/spec/behavior/signet-restart-client.spec.ts, keep/src/server.ts, keep/TESTING.md]
---
# T-0418 Keep's restart wait dials signet afresh for each watch and lock stream, so it reaches signet after the startup SVID expires

## Work

`keep/src/server.ts` dials `dialWorkload` once at startup and passes `workload.client` to `waitForRestart`. `@bytepunx/signet-client` 0.9.0 fetches one SVID per dial and holds it as static PEM, with no rotation. `waitForRestart` reopens its `watchServiceBundle` stream on that client after an error, and `acquireLock` opens `acquireRestartLock` on it. After the SVID expires, a reconnect presents an expired certificate. The watch loop retries it forever and never reports the error, so a bundle change starts no restart. T-0417 has the same change for tower, with the evidence.

1. Write `keep/spec/behavior/signet-restart-client.spec.ts` first. It drives the real `waitForRestart` with a fake dial whose clients' streams fail with "bad certificate" once that dial is marked expired. It shows that the startup client alone never resolves the wait after the expiry. Then it asserts that the new module's client resolves it with the restart lock.
2. Add `keep/src/lib/signet-restart-client.ts`, whose `watchServiceBundle` and `acquireRestartLock` each dial `dialWorkload` afresh and close that dial when the stream ends or on abort. Take the dial as a parameter.
3. In `keep/src/server.ts`, pass that client to `waitForRestart` in place of `workload.client`. Close the startup dial once nothing else uses it. `keep/src/sync-pricing.ts` and `keep/src/report-tenant-scope.ts` dial per run and do not poll, so they stay as they are.
4. In `keep/TESTING.md`, record the finding and the new spec.

This task waits for no other: it shares no file with the tower, herald, and chronicle tasks.

## Done when

- [ ] `keep/spec/behavior/signet-restart-client.spec.ts` fails against the startup client and passes through `signet-restart-client.ts`
- [ ] `keep/src/server.ts` waits for restarts through the new client
- [ ] `keep/TESTING.md` records the finding
- [ ] keep's behavior tier passes with `flai test keep/src/server.ts keep/src/lib/signet-restart-client.ts`

## Notes

Drafted by planner-S-0099. Keep the module's shape the same as T-0417's, so the four services read alike.
