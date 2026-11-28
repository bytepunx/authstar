---
id: T-0226
type: task
nature: remediation
title: "Keep's stripe-config store writes secrets/<namespace>/<service>/<key>.yaml, with a spec that reproduces I-0048"
status: done
parent: S-0052
owner: bytepunx
created: 2026-11-28T03:28:44Z
updated: 2026-11-28T04:16:05Z
transitions:
  - to: ready
    at: 2026-11-28T04:10:53Z
    by: agent-S-0052
  - to: in-progress
    at: 2026-11-28T04:10:54Z
    by: agent-S-0052
  - to: done
    at: 2026-11-28T04:16:05Z
    by: agent-S-0052
stream: S-0052
tags: [keep]
touches: [keep/src/lib/signet-stripe-config-store.ts, keep/src/server.ts, keep/spec/behavior/signet-stripe-config-store.spec.ts, keep/TESTING.md, keep/src/sync-pricing.ts]
usage:
  source: log
  seconds: 311
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 54
      output: 11985
      cache_read: 3763705
      cache_write: 82544
      cost: 1.584
---
# T-0226 Keep's stripe-config store writes secrets/<namespace>/<service>/<key>.yaml, with a spec that reproduces I-0048

## Work

- Give `createSignetStripeConfigStore` keep's own signet `namespace` and `service`, and pass them from `keep/src/server.ts`, where `SIGNET_NAMESPACE` and `SIGNET_SERVICE` (default `keep`) are already read for keep's own bundle.
- Build the archive path as `secrets/<namespace>/<service>/<key>.yaml`, as tower's `tower/src/lib/signet-admin.ts` (`buildSecretArchive`) and `scripts/kluster-signet-push.mjs` do. This covers the secret key, the webhook secret, and `paymentFailureAttempts`.
- Settle whether a SyncBundle that carries one secret file replaces the rest of keep's secrets. Tower already pushes portcullis's secrets one file at a time at provisioning, and portcullis keeps its others. If signet's behavior or the client's docs say otherwise, push both Stripe secrets in one archive instead. Record what you found in the store's header comment.
- Add a case to `keep/spec/behavior/signet-stripe-config-store.spec.ts` that fails on today's code. It reads the tar header names from the faked `syncBundle` writes and expects the three-segment path for each secret that `set()` and `setPaymentFailureAttempts()` push. Update the fixtures that use the old path.
- Rewrite the store's header comment and the `src/lib/signet-stripe-config-store.ts` entry in `keep/TESTING.md`, which both say there is no `secrets/<service>/` prefix.
- Waits for nothing: it is the fix itself.

## Done when

- The store's pushes name `secrets/<namespace>/<service>/<key>.yaml`, built from keep's own bootstrap coordinates.
- The new spec case fails before the fix, passes after it, and `flai test` on keep's changed paths passes.
- `keep/TESTING.md` and the store's comment describe the path and the SyncBundle finding as they now are.

## Notes
