---
id: T-0417
type: task
nature: improvement
title: Tower's restart wait dials signet afresh for each watch and lock stream, so it reaches signet after the startup SVID expires
status: done
parent: S-0099
owner: bytepunx
created: 2026-12-07T01:35:23Z
updated: 2026-12-08T23:57:21Z
transitions:
  - to: ready
    at: 2026-12-08T23:52:59Z
    by: agent-S-0099
  - to: in-progress
    at: 2026-12-08T23:52:59Z
    by: agent-S-0099
  - to: done
    at: 2026-12-08T23:57:21Z
    by: agent-S-0099
stream: S-0099
tags: [tower, signet]
touches: [tower/src/lib/signet-restart-client.ts, tower/spec/behavior/signet-restart-client.spec.ts, tower/src/server.ts, tower/TESTING.md]
usage:
  source: log
  seconds: 262
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 31
      output: 5952
      cache_read: 3042928
      cache_write: 26589
      cost: 0.9239
---
# T-0417 Tower's restart wait dials signet afresh for each watch and lock stream, so it reaches signet after the startup SVID expires

## Work

`tower/src/server.ts` dials `dialWorkload` once at startup and passes `workload.client` to `waitForRestart`. `@bytepunx/signet-client` 0.9.0 fetches one SVID per dial and holds it as static PEM, with no rotation (`dist/workload.js`, the comments above `workloadChannelCredentials` and `dialWorkload`). `waitForRestart` reopens its `watchServiceBundle` stream on that client after an error (`runWatchLoop`, backoff up to 30 s), and `acquireLock` opens `acquireRestartLock` on it. After the SVID expires, a reconnect presents an expired certificate. The watch loop retries it forever and never reports the error, so a bundle change starts no restart.

1. Write `tower/spec/behavior/signet-restart-client.spec.ts` first. It drives the real `waitForRestart` with a fake dial. Each dial hands out a client whose streams fail with "bad certificate" once that dial is marked expired. With the startup client alone, a bundle change after the expiry never resolves the wait. That is the finding criterion 1 asks for. Record it in the spec's description. Then assert that, through the new module, the same scenario resolves with the restart lock.
2. Add `tower/src/lib/signet-restart-client.ts`. It gives `waitForRestart` a `SecretsServiceClient`-shaped client whose `watchServiceBundle` and `acquireRestartLock` each dial `dialWorkload` afresh, so that each stream presents a current SVID. It closes each dial when its stream ends, and closes the open one on abort. Take the dial as a parameter so the spec can fake it.
3. In `tower/src/server.ts`, pass that client to `waitForRestart` in place of `workload.client`. The startup `getServiceBundle` keeps the startup dial. Close the startup dial once nothing else uses it.
4. In `tower/TESTING.md`, record the finding and the new spec next to the restart-on-bundle-change and SVID-rotation entries.

This task waits for no other: it shares no file with the keep, herald, and chronicle tasks.

## Done when

- [ ] `tower/spec/behavior/signet-restart-client.spec.ts` fails against the startup client and passes through `signet-restart-client.ts`
- [ ] `tower/src/server.ts` waits for restarts through the new client
- [ ] `tower/TESTING.md` records the finding
- [ ] tower's behavior tier passes with `flai test tower/src/server.ts tower/src/lib/signet-restart-client.ts`

## Notes

Drafted by planner-S-0099. The client shape and file name are a proposal; the story's agent may change them and say why in `## Decisions`.
