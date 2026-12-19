---
id: D-0201
title: "Repeat steward's e2e tier as separate runs with fresh servers, not --repeat-each: three operator-console.spec.ts tests change the one fake backend's state, so repeats after the first fail"
kind: cause
sources: [S-0143, T-0599]
topics: [testing, steward, sveltekit]
paths: [steward/tests/e2e/operator-console.spec.ts, steward/playwright.config.ts, steward/TESTING.md]
date: 2026-12-18
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0201 Repeat steward's e2e tier as separate runs with fresh servers, not --repeat-each: three operator-console.spec.ts tests change the one fake backend's state, so repeats after the first fail

S-0143 (accepted 2026-12-18) ran steward's e2e tier repeated to show its I-0115 fix held. `npm run test:e2e -- --repeat-each 5` in `steward/` gave 164 passed and 11 failed. Five plain `npx playwright test` runs, each with fresh servers, passed 35 of 35 every time.

The story's Notes say why: "The 11 failures are three `operator-console.spec.ts` tests that change the fake backend's state: reactivating globex, creating a role, and granting a permission. `--repeat-each` keeps one fake backend for the whole run, so repeats 2 to 5 found that state already changed (`strict mode violation: getByText('nobody@acme.test') resolved to 2 elements`)."

Its narrative's Decisions treat this as outside the story: "That is not the connect step and is outside this story, so the repeated run was taken as five runs with fresh servers." Its Open questions left open whether these failures deserve an issue. None was recorded by the time it was accepted.

So, to repeat steward's e2e, run the tier several times over rather than with `--repeat-each`, unless operator-console's tests have been made to reset the fake backend. A `--repeat-each` failure in those three tests does not mean a flake.

Source: S-0143 (`wip/archive/agents/S-0143.md` § Decisions, and the story's Notes § Repeated runs), T-0599.
