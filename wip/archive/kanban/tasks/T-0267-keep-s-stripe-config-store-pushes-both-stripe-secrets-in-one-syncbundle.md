---
id: T-0267
type: task
nature: remediation
title: Keep's stripe-config store pushes both Stripe secrets in one SyncBundle
status: done
parent: S-0063
owner: bytepunx
created: 2026-11-28T22:09:56Z
updated: 2026-11-28T22:34:40Z
transitions:
  - to: ready
    at: 2026-11-28T22:31:36Z
    by: agent-S-0063
  - to: in-progress
    at: 2026-11-28T22:31:36Z
    by: agent-S-0063
  - to: done
    at: 2026-11-28T22:34:40Z
    by: agent-S-0063
stream: S-0063
tags: [keep]
touches: [keep/src/lib/signet-stripe-config-store.ts, keep/spec/behavior/signet-stripe-config-store.spec.ts]
usage:
  source: log
  seconds: 184
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 16
      output: 1939
      cache_read: 1160124
      cache_write: 15217
      cost: 0.3926
---
# T-0267 Keep's stripe-config store pushes both Stripe secrets in one SyncBundle

## Work

In `keep/src/lib/signet-stripe-config-store.ts`, make `set()` write the secret key and the webhook secret in one archive sent in one `SyncBundle`, so one PATCH changes keep's bundle once (I-0050).

- Let `buildSecretArchive` take a list of `[key, content]` entries and write one USTAR header and padded body per entry, then the two end blocks, as `scripts/kluster-signet-push.mjs`'s `tarGz` does.
- Replace `pushSecret(key, value)` with `pushSecrets(entries)`: fetch the SOPS public key once, encrypt each value, send one `SyncBundle`, and reject with every key named when `response.errors` is not empty.
- `set()` calls it once with both entries. `setPaymentFailureAttempts()` calls it with its one entry.
- Update the in-memory snapshot only after the push resolves, as now.
- Rewrite the header comment's "One push per secret" paragraph: one push per request. Cite `integration/README.md`, which says `SyncBundle` adds or updates and never deletes, as the evidence that the bundle's other secrets stay.

In `keep/spec/behavior/signet-stripe-config-store.spec.ts`, make `pushedPaths()` read every entry of each archive, not the first header only. Add the case that reproduces I-0050: `set()` calls `syncBundle` once, and that one archive holds both secret paths under `secrets/<namespace>/<service>/`. Add a case where signetd rejects the push: `get()` still answers the old config. Keep the existing cases passing.

It waits for nothing: it is the first layer.

## Done when

- `set()` makes exactly one `syncBundle` call, whose archive holds `stripe-secret-key-<tenant>.yaml` and `stripe-webhook-secret-<tenant>.yaml`, and the spec asserts it.
- A rejected push leaves `get()` unchanged, and the spec asserts it.
- `flai test keep/src/lib/signet-stripe-config-store.ts keep/spec/behavior/signet-stripe-config-store.spec.ts` passes.

## Notes
