---
id: T-0519
type: task
nature: feature
title: The TypeScript core passes every conformance vector, gaining the contract's reasons it lacks without removing one
status: backlog
parent: S-0127
owner: bytepunx
created: 2026-12-16T05:57:39Z
updated: 2026-12-16T05:57:39Z
transitions: []
stream: S-0127
tags: [clients, typescript, testing]
touches: [clients/typescript/core/src/verify.ts, clients/typescript/core/src/errors.ts, clients/typescript/core/src/conformance.test.ts, clients/typescript/fastify/src/plugin.ts]
after: [T-0516]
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
