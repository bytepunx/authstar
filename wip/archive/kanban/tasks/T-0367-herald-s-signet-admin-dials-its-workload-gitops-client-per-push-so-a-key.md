---
id: T-0367
type: task
nature: remediation
title: Herald's signet admin dials its workload GitOps client per push, so a key rotation after the startup SVID expires presents a fresh one
status: done
parent: S-0091
owner: bytepunx
created: 2026-12-05T20:13:29Z
updated: 2026-12-07T04:46:48Z
transitions:
  - to: ready
    at: 2026-12-07T04:41:18Z
    by: agent-S-0091
  - to: in-progress
    at: 2026-12-07T04:41:19Z
    by: agent-S-0091
  - to: done
    at: 2026-12-07T04:46:48Z
    by: agent-S-0091
stream: S-0091
tags: [herald, signet]
touches: [herald/src/lib/signet-admin.ts, herald/spec/behavior/signet-admin.spec.ts]
usage:
  source: log
  seconds: 329
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 20
      output: 5873
      cache_read: 1242726
      cache_write: 34981
      cost: 0.6261
---
# T-0367 Herald's signet admin dials its workload GitOps client per push, so a key rotation after the startup SVID expires presents a fresh one

## Work

This task waits for no other: it changes herald's files alone.

In `herald/src/lib/signet-admin.ts`, `createSignetAdmin` calls `dialWorkloadGitOps` once and holds the client for the life of the process. I-0077's second instance found herald's key rotation failing with HTTP 502, "unable to verify the first certificate", on a pod that had not restarted.

Move the dial into `pushSecret`: dial at its start, run `getSopsPublicKey` and `syncBundle` on that connection, and close it in a `finally`, whether the push succeeded or failed. Keep the factory async with the same options, so `herald/src/server.ts` does not change. Rewrite the comments that say the client is dialed once.

In `herald/spec/behavior/signet-admin.spec.ts`, add a spec that reproduces the cause: the mocked `dialWorkloadGitOps` hands out a new fake client per dial, and a client stops working after its first push, as a connection holding an expired SVID does. Two `pushSecret` calls in a row must both succeed, with two dials and two closes. Add a spec that a failed push still closes its connection. Update the existing spec that expects one dial at creation.

## Done when

- Each `pushSecret` dials its own connection and closes it, success or failure.
- The new spec fails against the old code and passes against the new, and herald's behavior tier passes (`flai test herald/src/lib/signet-admin.ts`).
- `flai check --strict` is clean.

## Notes
