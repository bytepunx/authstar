---
id: T-0519
type: task
nature: feature
title: The TypeScript core passes every conformance vector, gaining the contract's reasons it lacks without removing one
status: done
parent: S-0127
owner: bytepunx
created: 2026-12-16T05:57:39Z
updated: 2026-12-16T07:03:33Z
transitions:
  - to: ready
    at: 2026-12-16T07:00:13Z
    by: agent-S-0127
  - to: in-progress
    at: 2026-12-16T07:00:13Z
    by: agent-S-0127
  - to: done
    at: 2026-12-16T07:03:33Z
    by: agent-S-0127
stream: S-0127
tags: [clients, typescript, testing]
touches: [clients/typescript/core/src/verify.ts, clients/typescript/core/src/errors.ts, clients/typescript/core/src/conformance.test.ts, clients/typescript/fastify/src/plugin.ts, clients/typescript/fastify/src/plugin.test.ts]
after: [T-0516]
usage:
  source: log
  seconds: 200
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 45
      output: 15424
      cache_read: 3371528
      cache_write: 62394
      cost: 1.3884
---
# T-0519 The TypeScript core passes every conformance vector, gaining the contract's reasons it lacks without removing one

## Work

Give `verifyInternalJwt` an option for the time to verify at, which `jose`'s `currentDate` takes, defaulting to the clock.

Write `clients/typescript/core/src/conformance.test.ts`. It reads `clients/conformance/jwks.json` as a `staticKeyProvider` and `vectors.json`, verifies each vector at its time against its expected tenant, and checks the claims or the reason code. Where the core refuses with a reason the contract does not name, such as a wrong tenant today, add the contract's reason to `AuthstarJwtErrorReason` and keep every reason it has, so the change is not breaking. Map each new reason in the Fastify plugin to the answer the contract gives: 401 for a refused token.

It waits for T-0516, whose vectors it reads. It shares no path with T-0518, so the two run together.

## Done when

- `scripts/test.sh clients/typescript` passes with the conformance test.
- The Fastify plugin's tests answer 401 for a wrong-tenant token.
- The commit that adds a reason is a `feat:`, so release-please gives `@bytepunx/authstar-core` a minor version.

## Notes
