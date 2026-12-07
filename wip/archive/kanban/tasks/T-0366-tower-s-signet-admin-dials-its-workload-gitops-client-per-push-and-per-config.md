---
id: T-0366
type: task
nature: remediation
title: Tower's signet admin dials its workload GitOps client per push and per config patch, so a write after the startup SVID expires presents a fresh one
status: done
parent: S-0091
owner: bytepunx
created: 2026-12-05T20:13:24Z
updated: 2026-12-07T04:46:46Z
transitions:
  - to: ready
    at: 2026-12-07T04:41:18Z
    by: agent-S-0091
  - to: in-progress
    at: 2026-12-07T04:41:18Z
    by: agent-S-0091
  - to: done
    at: 2026-12-07T04:46:46Z
    by: agent-S-0091
stream: S-0091
tags: [tower, signet]
touches: [tower/src/lib/signet-admin.ts, tower/spec/behavior/signet-admin.spec.ts]
usage:
  source: log
  seconds: 328
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 17
      output: 5141
      cache_read: 1087910
      cache_write: 30623
      cost: 0.5481
---
# T-0366 Tower's signet admin dials its workload GitOps client per push and per config patch, so a write after the startup SVID expires presents a fresh one

## Work

This task waits for no other: it changes tower's files alone.

In `tower/src/lib/signet-admin.ts`, `createSignetAdmin` calls `dialWorkloadGitOps` once and holds the client for the life of the process, so tenant-secret pushes to portcullis and tower, and config patches, fail with "bad certificate" once the startup SVID expires (I-0077).

Dial per call instead: `pushSecret` dials at its start, runs `getSopsPublicKey` and `syncBundle` on that connection, and closes it in a `finally`; `patchConfig` does the same around `patchServiceConfig`. Keep the factory async with the same options, so `tower/src/server.ts` does not change. Rewrite the comments that say the client is dialed once.

In `tower/spec/behavior/signet-admin.spec.ts`, add a spec that reproduces the cause: the mocked `dialWorkloadGitOps` hands out a new fake client per dial, and a client stops working after its first call, as a connection holding an expired SVID does. Two `pushSecret` calls in a row must both succeed, and so must a `pushSecret` followed by a `patchConfig`, with one dial and one close per call. Add a spec that a failed write still closes its connection. Update the existing specs that expect one dial at creation.

## Done when

- Each `pushSecret` and `patchConfig` dials its own connection and closes it, success or failure.
- The new spec fails against the old code and passes against the new, and tower's behavior tier passes (`flai test tower/src/lib/signet-admin.ts`).
- `flai check --strict` is clean.

## Notes
