---
id: T-0588
type: task
nature: remediation
title: clients/README.md drops the import-from-the-framework-package workaround, and I-0111 is closed naming the brand check
status: backlog
parent: S-0139
owner: bytepunx
created: 2026-12-17T03:31:08Z
updated: 2026-12-17T03:31:08Z
transitions: []
stream: S-0139
tags: [clients, typescript, docs]
touches: [clients/README.md, docs/developers/index.md, design/issues/I-0111-a-typescript-framework-package-answers-401-malformed-not-503-when-a-custom-key.md, design/issues/summary.md]
after: [T-0582, T-0583, T-0584, T-0585, T-0586, T-0587]
---
# T-0588 clients/README.md drops the import-from-the-framework-package workaround, and I-0111 is closed naming the brand check

## Work

This task waits for T-0582 through T-0587: the docs describe, and the issue's reason names, the fix as every package ships it.

- In `clients/README.md` § Framework packages, replace the paragraph saying a custom key provider's error from the published `@bytepunx/authstar-core` is answered 401 `malformed`. Say instead that each package recognises an `AuthstarJwtError` from any copy of core, by its brand or its name and reason, so a key provider may import it from core or from the framework package, and name `isAuthstarJwtError` as the check to use in place of `instanceof` across copies. Keep the advice that the package bundles core, so no other authstar package needs installing.
- In `docs/developers/index.md`, make the line on importing key providers "from the same package" say that is a convenience, not a requirement, linking to the section above. Change nothing else there.
- Close the issue: `flai issue close I-0111 --reason "<reason>"`, the reason naming `isAuthstarJwtError` in core, its use in core's `verify.ts` and in the fastify, express, hono, koa, and nestjs packages, and the tests that reproduce it (core's verify test and the nestjs dist case). flai writes the issue file and `design/issues/summary.md`.

## Done when

- `clients/README.md` no longer says a published core's `AuthstarJwtError` is answered 401 `malformed`.
- `flai test clients/README.md docs/developers/index.md` passes.
- `flai issue list` shows I-0111 closed, with a reason naming the fix.

## Notes
