---
id: T-0584
type: task
nature: remediation
title: The Express middleware maps a key provider's AuthstarJwtError from another copy of core to 503 key-resolution-failed
status: done
parent: S-0139
owner: bytepunx
created: 2026-12-17T03:30:42Z
updated: 2026-12-18T17:28:49Z
transitions:
  - to: ready
    at: 2026-12-18T17:24:26Z
    by: agent-S-0139
  - to: in-progress
    at: 2026-12-18T17:28:36Z
    by: agent-S-0139
  - to: done
    at: 2026-12-18T17:28:49Z
    by: agent-S-0139
stream: S-0139
tags: [clients, typescript]
touches: [clients/typescript/express/src/middleware.ts, clients/typescript/express/src/middleware.test.ts, clients/typescript/express/src/index.ts]
after: [T-0582]
usage:
  source: log
  seconds: 13
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 1
      output: 238
      cache_read: 73063
      cache_write: 1811
      cost: 0.0339
---
# T-0584 The Express middleware maps a key provider's AuthstarJwtError from another copy of core to 503 key-resolution-failed

## Work

This task waits for T-0582, which adds `isAuthstarJwtError` to core and makes core's `verify.ts` use it.

- In `clients/typescript/express/src/middleware.ts`, make `reasonOf` answer `isAuthstarJwtError(err) ? err.reason : 'malformed'`, imported from `@bytepunx/authstar-core`, in place of `instanceof`.
- Re-export `isAuthstarJwtError` from `clients/typescript/express/src/index.ts`, beside `AuthstarJwtError`.
- In `clients/typescript/express/src/middleware.test.ts`, add a test that reproduces I-0111: a `getKeyForRequest` that throws an error of a class defined in the test, standing for another copy of core (name `AuthstarJwtError`, reason `key-resolution-failed`), is answered 503 with reason `key-resolution-failed`, not 401 `malformed`.
- Commit as a `fix` scoped to express, so release-please cuts the package a release that bundles the fixed core. Leave the version to release-please.

## Done when

- `middleware.ts` no longer uses `instanceof AuthstarJwtError`.
- The new test passes, and fails with T-0582's core change reverted.
- `flai test clients/typescript/express/src/middleware.ts` passes.

## Notes
