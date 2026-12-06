---
id: T-0376
type: task
nature: remediation
title: Herald's boot builds consequent and seeds its templates again, within a bound, when the store fails
status: done
parent: S-0081
owner: bytepunx
created: 2026-12-05T20:14:11Z
updated: 2026-12-06T07:28:34Z
transitions:
  - to: ready
    at: 2026-12-06T07:24:16Z
    by: agent-S-0081
  - to: in-progress
    at: 2026-12-06T07:24:16Z
    by: agent-S-0081
  - to: done
    at: 2026-12-06T07:28:34Z
    by: agent-S-0081
stream: S-0081
tags: [herald]
touches: [herald/src/lib/seed-templates.ts, herald/src/lib/boot-consequent.ts, herald/spec/behavior/seed-templates.spec.ts, herald/spec/behavior/boot-consequent.spec.ts]
usage:
  source: log
  seconds: 258
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 41
      output: 10385
      cache_read: 3130019
      cache_write: 51256
      cost: 1.1961
---
# T-0376 Herald's boot builds consequent and seeds its templates again, within a bound, when the store fails

## Work

Reproduce I-0057 first, in `herald/spec/behavior/seed-templates.spec.ts`. Build a real consequent whose actor store library's `create('template')` rejects once, as consequent-postgres does when the connection drops while it creates the type's tables. On main, `seedBuiltInTemplates` then throws `TypeError: Cannot read properties of null (reading 'actor')` from consequent's `dispatch.js`. The cause: consequent 2.0.1's `getAdapter` caches the failed adapter promise per type, and `onStoreAdapterFailure` resolves `undefined`, so `fetch` returns nothing and `handle` dispatches to a null instance.

Then fix it in two parts:

- `herald/src/lib/seed-templates.ts`: when `consequent.fetch('template', …)` yields no instance, throw a named error saying the template store could not be loaded, rather than calling `handle` into the null instance.
- `herald/src/lib/boot-consequent.ts`: a function that builds consequent from a factory and seeds the built-in templates, and on a failure builds a fresh consequent and tries again. A retry inside one consequent cannot recover, because the failed adapter stays cached. Bound it by attempts and back-off so that boot gives up, exiting non-zero with the last error, well inside golden-path step 5's 120 s wait: for example 5 attempts at 1, 2, 4, and 8 s. Log each failed attempt at `warn`, as `logging.md` asks of a recoverable error.

Add `herald/spec/behavior/boot-consequent.spec.ts`: a store that fails once boots on the second attempt and seeds the template once; a store that always fails gives up after the bound with the named error.

This task waits for no other task: it takes consequent through a factory, so it needs neither the pool nor the server.

## Done when

- The reproduction fails on main with the `'actor' of null` TypeError and passes with the fix.
- `boot-consequent.spec.ts` covers recovery on a later attempt and giving up after the bound.
- `flai test` passes on the four paths.

## Notes
