---
id: D-0069
title: "Keep's tsc type-checks src only, not spec: a type-level refusal is proven by src's types, and no spec-side type test can prove it"
kind: decision
sources: [S-0026, T-0147]
topics: [keep, node, testing, code]
paths: [keep/tsconfig.json, keep/package.json]
date: 2026-11-27
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0069 Keep's tsc type-checks src only, not spec: a type-level refusal is proven by src's types, and no spec-side type test can prove it

S-0026's T-0147 removed keep's `UsageScope` type so that no `entitlement.*` event type admits `{tenant}`. It wrote no spec that proves the type refusal. Its narrative's Decisions: "No spec-side type test: keep's tsc covers src only, and src's types now reject `{tenant}`, which the sub-agent confirmed with a scratch file it then deleted."

`keep/tsconfig.json` includes `src/**/*.ts` only, with `rootDir` `./src`, and excludes `spec`. `npm run typecheck` (`tsc --noEmit`) and `npm run build` (`tsc`) never read a spec. So a type error written into a spec under `keep/spec` fails no tier.

A later keep story that narrows a type proves it in src, or checks it once by hand with a scratch file under `src` that it deletes. It does not add a spec that expects a type error. Widening keep's tsconfig to cover spec would be a change of its own.

Source: S-0026 (`wip/archive/agents/S-0026.md` § Decisions), T-0147, `keep/tsconfig.json`.
