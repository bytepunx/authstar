---
id: T-0583
type: task
nature: remediation
title: The Fastify plugin maps a key provider's AuthstarJwtError from another copy of core to 503 key-resolution-failed
status: backlog
parent: S-0139
owner: bytepunx
created: 2026-12-17T03:30:37Z
updated: 2026-12-17T03:30:37Z
transitions: []
stream: S-0139
tags: [clients, typescript]
touches: [clients/typescript/fastify/src/plugin.ts, clients/typescript/fastify/src/plugin.test.ts, clients/typescript/fastify/src/index.ts]
after: [T-0582]
---
# T-0583 The Fastify plugin maps a key provider's AuthstarJwtError from another copy of core to 503 key-resolution-failed

## Work

This task waits for T-0582, which adds `isAuthstarJwtError` to core and makes core's `verify.ts` use it.

- In `clients/typescript/fastify/src/plugin.ts`, replace each `err instanceof AuthstarJwtError ? err.reason : 'malformed'` with `isAuthstarJwtError(err) ? err.reason : 'malformed'`, imported from `@bytepunx/authstar-core`.
- Re-export `isAuthstarJwtError` from `clients/typescript/fastify/src/index.ts`, beside `AuthstarJwtError`.
- In `clients/typescript/fastify/src/plugin.test.ts`, add a test that reproduces I-0111: a `getKeyForRequest` that throws an error of a class defined in the test, standing for another copy of core (name `AuthstarJwtError`, reason `key-resolution-failed`), is answered 503 with reason `key-resolution-failed`, not 401 `malformed`.
- Commit as a `fix` scoped to fastify, so release-please cuts the plugin a release that bundles the fixed core. Leave `CHANGELOG.md` and the version to release-please.

## Done when

- `plugin.ts` no longer uses `instanceof AuthstarJwtError`.
- The new test passes, and fails with T-0582's core change reverted.
- `flai test clients/typescript/fastify/src/plugin.ts` passes.

## Notes
