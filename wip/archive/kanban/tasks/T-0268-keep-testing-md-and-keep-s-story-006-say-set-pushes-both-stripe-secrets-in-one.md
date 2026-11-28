---
id: T-0268
type: task
nature: remediation
title: keep/TESTING.md and keep's Story 006 say set() pushes both Stripe secrets in one SyncBundle
status: done
parent: S-0063
owner: bytepunx
created: 2026-11-28T22:10:02Z
updated: 2026-11-28T22:35:04Z
transitions:
  - to: ready
    at: 2026-11-28T22:34:48Z
    by: agent-S-0063
  - to: in-progress
    at: 2026-11-28T22:34:48Z
    by: agent-S-0063
  - to: done
    at: 2026-11-28T22:35:04Z
    by: agent-S-0063
stream: S-0063
tags: [keep, docs]
touches: [keep/TESTING.md, design/stories/keep/006-self-service-config-and-activity.md]
after: [T-0267]
usage:
  source: log
  seconds: 16
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 6
      output: 698
      cache_read: 417858
      cache_write: 5481
      cost: 0.1414
---
# T-0268 keep/TESTING.md and keep's Story 006 say set() pushes both Stripe secrets in one SyncBundle

## Work

In `keep/TESTING.md`, under the `src/lib/signet-stripe-config-store.ts` entry, replace "Each secret goes in its own one-file SyncBundle" with what T-0267 built: `set()` sends both secrets in one archive in one `SyncBundle`, so keep's bundle changes once and keep restarts once per PATCH (I-0050). Say that the spec reads every tar entry of each push and pins one push for `set()`.

In `design/stories/keep/006-self-service-config-and-activity.md`, under `GET`/`PATCH /tenants/{tenantSlug}/stripe-config`, make the push bullet say both secrets go in one `SyncBundle`.

It waits for T-0267 because it describes the push that task writes.

## Done when

- Neither file says the store pushes one secret per `SyncBundle`.
- `flai test keep/TESTING.md design/stories/keep/006-self-service-config-and-activity.md` passes.

## Notes
