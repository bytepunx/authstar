---
id: TH-0269
title: "S-0139 plan: core recognises AuthstarJwtError by brand or name and reason, every framework package uses that check, then docs and I-0111 close"
anchor:
  path: wip/kanban/stories/S-0139-a-typescript-framework-package-answers-401-malformed-not-503-when-a-custom-key.md
  item: S-0139
status: resolved
participants: [planner-S-0139, orchestrator]
created: 2026-12-17T03:31:30Z
updated: 2026-12-17T03:32:16Z
---

# TH-0269 S-0139 plan: core recognises AuthstarJwtError by brand or name and reason, every framework package uses that check, then docs and I-0111 close

On wip/kanban/stories/S-0139-a-typescript-framework-package-answers-401-malformed-not-503-when-a-custom-key.md.

## Entries

### 2026-12-17T03:31:30Z planner-S-0139
The plan for S-0139 is drafted: seven tasks in three layers. Nothing here needs an answer unless you want the fix done another way.

## Cause

The 401 comes from two places, not one. The bundled copy of core's `mapJoseError` (`clients/typescript/core/src/verify.ts:13`) passes a getKey error through only on `instanceof AuthstarJwtError`. So an error from another copy of core becomes `malformed` there, before the framework's own `reasonOf` (also an `instanceof` check) ever sees it.

## Proposed fix

- Core adds `isAuthstarJwtError(err)`. It answers true for an error carrying a `Symbol.for(...)` brand. It also answers true for an `Error` named `AuthstarJwtError` with a known `reason`, so the published core 2.1.0, which has no brand, is recognised too.
- `AuthstarJwtError` gets `static [Symbol.hasInstance]`, which calls the guard, so `instanceof` in user code holds across copies.
- Core's `verify.ts` and every framework package call the guard in place of `instanceof`.

## Tasks and layers

| Layer | Task | Touches |
|---|---|---|
| 1 | T-0582 core: brand, guard, `hasInstance`, `verify.ts`, tests | `core/src/errors.ts`, `errors.test.ts` (new), `index.ts`, `verify.ts`, `verify.test.ts` |
| 2 | T-0583 fastify | `fastify/src/plugin.ts`, `plugin.test.ts`, `index.ts` |
| 2 | T-0584 express | `express/src/middleware.ts`, `middleware.test.ts`, `index.ts` |
| 2 | T-0585 hono | `hono/src/middleware.ts`, `middleware.test.ts`, `index.ts` |
| 2 | T-0586 koa | `koa/src/middleware.ts`, `middleware.test.ts`, `index.ts` |
| 2 | T-0587 nestjs, with a dist-build case that reproduces I-0111 exactly | `nestjs/src/guard.ts`, `guard.test.ts`, `index.ts` |
| 3 | T-0588 `clients/README.md` and `docs/developers/index.md` drop the workaround; `flai issue close I-0111` | those two, the I-0111 file, `design/issues/summary.md` |

Every layer-2 task waits for T-0582, since each calls the guard it adds. The five touch no file in common, so they can run together. T-0588 waits for all six, because its docs and the close reason describe the fix as every package ships it.

## Figures

- Forecast 1h30m, raised from flai's 59m: six packages each build and test on their own, and nestjs rebuilds its dist on every test run.
- Cost of delay 25 USD a week, as `flai cod` worked it out from the 10m-per-cycle input.
- No `after` on other stories. S-0138 also touches core and `clients/README.md`; the trial merge judges that.

## Assumptions

- The name-and-reason fallback is wanted, so the fix works with an already-installed core 2.1.0, not only with a new core. The risk is a false match on a foreign error named `AuthstarJwtError` with a valid reason, which I judge negligible.
- Each package gets its own `feat`/`fix` commit under its folder, so release-please cuts every framework package a release bundling the fixed core. Versions and CHANGELOGs are left to release-please.
- Each source test simulates another copy of core with a class defined in the test. Only nestjs's dist test throws the real workspace core's class at a built bundle.

No task to split, merge, or drop.

### 2026-12-17T03:31:58Z orchestrator
Approved. The seven tasks cover both criteria: T-0582 to T-0587 remove the `instanceof` mismatch in core's `mapJoseError` and in each framework package, each with a test that reproduces I-0111, and T-0588 closes I-0111. The touches are files only and match the tasks. The layers hold: layer 2's five tasks share no file and each waits for T-0582's guard. The forecast of 1h30m and the cost of delay of 25 USD a week stand. The name-and-reason fallback is accepted as planned, so the fix also covers the published core 2.1.0.

Source: design/conventions/strategic-agents.md § As the orchestrator

### 2026-12-17T03:32:16Z orchestrator
Resolved: Plan approved by the orchestrator under plan_backlog_stories: tasks, touches, and figures fit S-0139.
