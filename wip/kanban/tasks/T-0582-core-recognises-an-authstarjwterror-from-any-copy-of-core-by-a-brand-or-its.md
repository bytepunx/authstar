---
id: T-0582
type: task
nature: remediation
title: Core recognises an AuthstarJwtError from any copy of core by a brand or its name and reason, and verify passes a getKey error from another copy through
status: done
parent: S-0139
owner: bytepunx
created: 2026-12-17T03:30:28Z
updated: 2026-12-18T17:26:20Z
transitions:
  - to: ready
    at: 2026-12-18T17:24:25Z
    by: agent-S-0139
  - to: in-progress
    at: 2026-12-18T17:24:29Z
    by: agent-S-0139
  - to: done
    at: 2026-12-18T17:26:20Z
    by: agent-S-0139
stream: S-0139
tags: [clients, typescript]
touches: [clients/typescript/core/src/errors.ts, clients/typescript/core/src/errors.test.ts, clients/typescript/core/src/index.ts, clients/typescript/core/src/verify.ts, clients/typescript/core/src/verify.test.ts]
usage:
  source: log
  seconds: 111
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 9
      output: 2131
      cache_read: 655259
      cache_write: 16241
      cost: 0.3036
---
# T-0582 Core recognises an AuthstarJwtError from any copy of core by a brand or its name and reason, and verify passes a getKey error from another copy through

## Work

This task waits for nothing: the framework tasks call what it adds.

- In `clients/typescript/core/src/errors.ts`, give `AuthstarJwtError` a brand: a property keyed by `Symbol.for('@bytepunx/authstar-core/AuthstarJwtError')`, set on every instance. Add and export `isAuthstarJwtError(err: unknown): err is AuthstarJwtError`. It answers true for a branded error, or for an `Error` whose `name` is `'AuthstarJwtError'` and whose `reason` is one of `AuthstarJwtErrorReason`'s members, so that an error from the published core 2.1.0, which has no brand, is recognised too. Keep the members in one array the type is derived from, so the two cannot drift.
- Give the class `static [Symbol.hasInstance](value)` that answers `isAuthstarJwtError(value)`, so `instanceof AuthstarJwtError` in user code holds across copies of core.
- Export `isAuthstarJwtError` from `clients/typescript/core/src/index.ts`.
- In `clients/typescript/core/src/verify.ts`, make `mapJoseError` pass a getKey error through when `isAuthstarJwtError(err)`, not on `instanceof`. This is where a custom key provider's `key-resolution-failed` from another copy of core turns into `malformed` today, inside every framework package's bundled core.
- Add `clients/typescript/core/src/errors.test.ts`: the guard answers true for a core error, for a branded error from another class, and for an unbranded `Error` named `AuthstarJwtError` with a known reason; false for an unknown reason, a plain `Error`, `null`, and a string; `instanceof` holds for the foreign error.
- In `clients/typescript/core/src/verify.test.ts`, add a test that reproduces I-0111: `verifyInternalJwt` with a getKey that throws an error of a class defined in the test, standing for another copy of core (name `AuthstarJwtError`, reason `key-resolution-failed`), rejects with reason `key-resolution-failed`, not `malformed`.
- Commit as a `feat` scoped to core. Leave `CHANGELOG.md` and the version to release-please.

## Done when

- `isAuthstarJwtError` is exported from `@bytepunx/authstar-core`, and `verify.ts` no longer uses `instanceof AuthstarJwtError`.
- The new verify test fails on the old `mapJoseError` and passes now.
- `flai test clients/typescript/core/src/errors.ts clients/typescript/core/src/verify.ts` passes.

## Notes
