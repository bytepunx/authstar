---
id: T-0365
type: task
nature: remediation
title: Keep's signet Stripe-config store dials its workload GitOps client per push, so a push after the startup SVID expires presents a fresh one
status: done
parent: S-0091
owner: bytepunx
created: 2026-12-05T20:13:18Z
updated: 2026-12-07T04:46:42Z
transitions:
  - to: ready
    at: 2026-12-07T04:41:18Z
    by: agent-S-0091
  - to: in-progress
    at: 2026-12-07T04:41:18Z
    by: agent-S-0091
  - to: done
    at: 2026-12-07T04:46:42Z
    by: agent-S-0091
stream: S-0091
tags: [keep, signet]
touches: [keep/src/lib/signet-stripe-config-store.ts, keep/spec/behavior/signet-stripe-config-store.spec.ts]
usage:
  source: log
  seconds: 324
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 20
      output: 5844
      cache_read: 1236554
      cache_write: 34808
      cost: 0.623
---
# T-0365 Keep's signet Stripe-config store dials its workload GitOps client per push, so a push after the startup SVID expires presents a fresh one

## Work

This task waits for no other: it changes keep's files alone.

In `keep/src/lib/signet-stripe-config-store.ts`, `createSignetStripeConfigStore` calls `dialWorkloadGitOps` once and holds the client for the life of the process. `@bytepunx/signet-client` 0.9.0 fetches one X.509 SVID per dial with no background rotation, so once that SVID expires (SPIRE's default TTL is 4h) every `SyncBundle` is refused with "bad certificate" (I-0077).

Move the dial into `pushSecrets`: dial at the start of each push, run `getSopsPublicKey` and `syncBundle` on that connection, and `close()` it in a `finally`, whether the push succeeded or failed. Keep the factory async with the same options, so `keep/src/server.ts` and `keep/src/sync-pricing.ts` do not change. Rewrite the comments that say the client is dialed once.

In `keep/spec/behavior/signet-stripe-config-store.spec.ts`, which mocks `dialWorkloadGitOps`, add a spec that reproduces the cause: the mock hands out a new fake client per dial, and a client stops working after its first push, as a connection holding an expired SVID does. Two `set` calls in a row must both succeed, with two dials and two closes. Before the fix the second push fails on the first client. Add a spec that a failed push still closes its connection. Update the existing specs that expect one dial at creation.

## Done when

- Each Stripe-config push dials its own connection and closes it, success or failure.
- The new spec fails against the old code and passes against the new, and keep's behavior tier passes (`flai test keep/src/lib/signet-stripe-config-store.ts`).
- `flai check --strict` is clean.

## Notes
