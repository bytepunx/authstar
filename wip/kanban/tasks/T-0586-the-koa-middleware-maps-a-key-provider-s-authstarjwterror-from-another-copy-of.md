---
id: T-0586
type: task
nature: remediation
title: The Koa middleware maps a key provider's AuthstarJwtError from another copy of core to 503 key-resolution-failed
status: backlog
parent: S-0139
owner: bytepunx
created: 2026-12-17T03:30:52Z
updated: 2026-12-17T03:30:52Z
transitions: []
stream: S-0139
tags: [clients, typescript]
touches: [clients/typescript/koa/src/middleware.ts, clients/typescript/koa/src/middleware.test.ts, clients/typescript/koa/src/index.ts]
after: [T-0582]
---
# T-0586 The Koa middleware maps a key provider's AuthstarJwtError from another copy of core to 503 key-resolution-failed

## Work

This task waits for T-0582, which adds `isAuthstarJwtError` to core and makes core's `verify.ts` use it.

- In `clients/typescript/koa/src/middleware.ts`, make its reason mapping answer `isAuthstarJwtError(err) ? err.reason : 'malformed'`, imported from `@bytepunx/authstar-core`, in place of `instanceof`.
- Re-export `isAuthstarJwtError` from `clients/typescript/koa/src/index.ts`, beside `AuthstarJwtError`.
- In `clients/typescript/koa/src/middleware.test.ts`, add a test that reproduces I-0111: a `getKeyForRequest` that throws an error of a class defined in the test, standing for another copy of core (name `AuthstarJwtError`, reason `key-resolution-failed`), is answered 503 with reason `key-resolution-failed`, not 401 `malformed`.
- Commit as a `fix` scoped to koa, so release-please cuts the package a release that bundles the fixed core. Leave the version to release-please.

## Done when

- `middleware.ts` no longer uses `instanceof AuthstarJwtError`.
- The new test passes, and fails with T-0582's core change reverted.
- `flai test clients/typescript/koa/src/middleware.ts` passes.

## Notes
