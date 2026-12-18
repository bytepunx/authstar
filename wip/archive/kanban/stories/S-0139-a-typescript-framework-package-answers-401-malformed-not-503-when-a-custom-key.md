---
id: S-0139
type: story
nature: remediation
title: A TypeScript framework package answers 401 malformed, not 503, when a custom key provider throws the published core's AuthstarJwtError, because each package bundles its own copy of core
status: done
owner: bytepunx
created: 2026-12-17T03:26:57Z
updated: 2026-12-18T19:36:41Z
transitions:
  - to: ready
    at: 2026-12-17T09:12:59Z
    by: orchestrator
  - to: in-progress
    at: 2026-12-18T17:23:35Z
    by: agent-S-0139
  - to: review
    at: 2026-12-18T17:31:04Z
    by: agent-S-0139
  - to: done
    at: 2026-12-18T19:36:41Z
    by: bytepunx
tags: [clients, typescript]
topics: [jwt, release, typescript]
touches: [clients/typescript/core/src/errors.ts, clients/typescript/core/src/errors.test.ts, clients/typescript/core/src/index.ts, clients/typescript/core/src/verify.ts, clients/typescript/core/src/verify.test.ts, clients/typescript/fastify/src/plugin.ts, clients/typescript/fastify/src/plugin.test.ts, clients/typescript/fastify/src/index.ts, clients/typescript/express/src/middleware.ts, clients/typescript/express/src/middleware.test.ts, clients/typescript/express/src/index.ts, clients/typescript/hono/src/middleware.ts, clients/typescript/hono/src/middleware.test.ts, clients/typescript/hono/src/index.ts, clients/typescript/koa/src/middleware.ts, clients/typescript/koa/src/middleware.test.ts, clients/typescript/koa/src/index.ts, clients/typescript/nestjs/src/guard.ts, clients/typescript/nestjs/src/guard.test.ts, clients/typescript/nestjs/src/index.ts, clients/README.md, docs/developers/index.md, design/issues/I-0111-a-typescript-framework-package-answers-401-malformed-not-503-when-a-custom-key.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 460
  priced_by: harness
  turns:
    - day: 2026-12-18
      work: 47
  models:
    - model: claude-opus-5-5
      input: 98
      output: 23701
      cache_read: 7287991
      cache_write: 180642
      cost: 3.3771
  strategic:
    - kind: planner
      seconds: 241
      estimated: true
      models:
        - model: claude-haiku-5-5
          input: 12
          output: 6577
          cache_read: 162907
          cache_write: 49078
          cost: 0.0111
        - model: claude-opus-5-5
          input: 36
          output: 19117
          cache_read: 1566380
          cache_write: 101344
          cost: 1.5065
    - kind: orchestrator
      seconds: 159
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 62
          output: 413
          cache_read: 1897809
          cache_write: 300617
          cost: 2.3652
cost_of_delay:
  inputs:
    time_lost_per_cycle: 10m
    by: flai
    at: 2026-12-17T03:26:57Z
  value: 25
  by: planner-S-0139
  at: 2026-12-17T03:30:07Z
forecast:
  duration: 1h30m
  delivery: 2026-12-19T04:37:00Z
  basis: "Its own forecast of 1h30m; 1st in the pull order with an in-progress limit of 2, with nothing ahead of it."
  by: flai
  at: 2026-12-18T17:23:28Z
finalized:
  by: orchestrator
  at: 2026-12-17T03:30:37Z
---
# S-0139 A TypeScript framework package answers 401 malformed, not 503, when a custom key provider throws the published core's AuthstarJwtError, because each package bundles its own copy of core

## Goal

This story remediates [I-0111](../../../design/issues/I-0111-a-typescript-framework-package-answers-401-malformed-not-503-when-a-custom-key.md), "A TypeScript framework package answers 401 malformed, not 503, when a custom key provider throws the published core's AuthstarJwtError, because each package bundles its own copy of core". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0111 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0111 is closed with `flai issue close I-0111 --reason` saying what fixed it

## Tasks
- T-0582 Core recognises an AuthstarJwtError from any copy of core by a brand or its name and reason, and verify passes a getKey error from another copy through
- T-0583 The Fastify plugin maps a key provider's AuthstarJwtError from another copy of core to 503 key-resolution-failed
- T-0584 The Express middleware maps a key provider's AuthstarJwtError from another copy of core to 503 key-resolution-failed
- T-0585 The Hono middleware maps a key provider's AuthstarJwtError from another copy of core to 503 key-resolution-failed
- T-0586 The Koa middleware maps a key provider's AuthstarJwtError from another copy of core to 503 key-resolution-failed
- T-0587 The NestJS guard, built and from source, maps a key provider's AuthstarJwtError from the published core to 503 key-resolution-failed
- T-0588 clients/README.md drops the import-from-the-framework-package workaround, and I-0111 is closed naming the brand check

## Notes

Cost of delay inputs set by flai from I-0111. time_lost_per_cycle 10m: 10m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-16T09:27:43Z, 0.7 days before this story; under one cycle counts as one).

### Planning

Proposed fix, from I-0111's one instance (S-0130, T-0524). The 401 has two places, not one. The bundled copy of core's `mapJoseError` (`clients/typescript/core/src/verify.ts`) passes a getKey error through only when `err instanceof AuthstarJwtError`, so a foreign copy's error becomes `malformed` there before any framework sees it. Each framework's `reasonOf` (or `statusForReason` in fastify) does the same `instanceof` check. So core gains `isAuthstarJwtError(err)`, which recognises an error by a brand, `Symbol.for(...)` set by the class, or else by `name === 'AuthstarJwtError'` and a `reason` among `AuthstarJwtErrorReason`'s members, so that the published core 2.1.0, which carries no brand, is recognised too. The class's `static [Symbol.hasInstance]` delegates to the guard, so `instanceof` in user code holds across copies. Core's `verify.ts` and every framework package call the guard. Each package gets its own commit under its folder, so release-please gives each a release (core a minor for the new export, the frameworks a patch).

Touches, all files, none a folder:

| Touch | From |
|---|---|
| `clients/typescript/core/src/errors.ts`, `index.ts`, `verify.ts` | layout: the error class, its export, and the `instanceof` in `mapJoseError` |
| `clients/typescript/core/src/errors.test.ts` (new), `verify.test.ts` | layout: the guard's tests and the getKey pass-through test |
| `clients/typescript/{fastify,express,hono,koa}/src/{plugin,middleware}.ts`, `.test.ts`, `index.ts` | layout: each package's `instanceof` mapping, its test, and its re-export of core |
| `clients/typescript/nestjs/src/guard.ts`, `guard.test.ts`, `index.ts` | layout: the guard's mapping and its source-and-dist test |
| `clients/README.md` | design: § Framework packages documents the workaround this fix removes |
| `docs/developers/index.md` | design: line 25 tells readers to import key providers from the same package |
| `design/issues/I-0111-...md`, `design/issues/summary.md` | goal: criterion 2, `flai issue close` writes both |

`flai touches suggest` listed co-changes, mostly other issue files and `clients/typescript/core/src/types.ts`. None is taken: the reason type lives in `errors.ts`, and no other issue is in scope.

No `after`: the story reads no other story's output. S-0138 also touches core and `clients/README.md`; the trial merge judges that overlap.

Forecast: flai gave 59m (135 s per unit of size over 30 large remediation stories, size 26). Raised to 1h30m because each of the six packages builds and tests on its own, and nestjs rebuilds its dist for every test run. Delivery moved 31m later by the same difference.

Cost of delay: 25 USD a week, as `flai cod` worked it out from the operator's input of 10m lost per 168h cycle at 150 USD an hour. It stands: one occurrence, and a documented workaround in `clients/README.md`.
