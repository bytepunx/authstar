---
id: T-0587
type: task
nature: remediation
title: The NestJS guard, built and from source, maps a key provider's AuthstarJwtError from the published core to 503 key-resolution-failed
status: done
parent: S-0139
owner: bytepunx
created: 2026-12-17T03:30:57Z
updated: 2026-12-18T17:28:53Z
transitions:
  - to: ready
    at: 2026-12-18T17:24:28Z
    by: agent-S-0139
  - to: in-progress
    at: 2026-12-18T17:28:37Z
    by: agent-S-0139
  - to: done
    at: 2026-12-18T17:28:53Z
    by: agent-S-0139
stream: S-0139
tags: [clients, typescript]
touches: [clients/typescript/nestjs/src/guard.ts, clients/typescript/nestjs/src/guard.test.ts, clients/typescript/nestjs/src/index.ts]
after: [T-0582]
usage:
  source: log
  seconds: 16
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
# T-0587 The NestJS guard, built and from source, maps a key provider's AuthstarJwtError from the published core to 503 key-resolution-failed

## Work

This task waits for T-0582, which adds `isAuthstarJwtError` to core and makes core's `verify.ts` use it.

- In `clients/typescript/nestjs/src/guard.ts`, make `reasonOf` answer `isAuthstarJwtError(err) ? err.reason : 'malformed'`, imported from `@bytepunx/authstar-core`, in place of `instanceof`.
- Re-export `isAuthstarJwtError` from `clients/typescript/nestjs/src/index.ts`, beside `AuthstarJwtError`.
- In `clients/typescript/nestjs/src/guard.test.ts`, which runs each case on the source and on the tsup dist, add the case I-0111 was found by: against the dist build, a `getKeyForRequest` that throws the workspace core's `AuthstarJwtError('key-resolution-failed')`, not the build's own class, is answered 503 with reason `key-resolution-failed`, not 401 `malformed`. Keep the note at the top of the file on each build taking its own error class true.
- Commit as a `fix` scoped to nestjs, so release-please cuts the package a release that bundles the fixed core. Leave the version to release-please.

## Done when

- `guard.ts` no longer uses `instanceof AuthstarJwtError`.
- The new dist case passes, and fails with T-0582's core change reverted.
- `flai test clients/typescript/nestjs/src/guard.ts` passes.

## Notes
