---
id: D-0166
title: Since S-0096, web's and steward's npm test runs svelte-check first through pretest, and scripts/check-type-tiers.sh fails the test tier when an npm project's npm test leaves its check script out
kind: cause
sources: [I-0009, S-0096]
topics: [testing, web, steward, sveltekit, tooling]
paths: [web/package.json, steward/package.json, scripts/check-type-tiers.sh, scripts/check-type-tiers.test.sh, scripts/test.sh, scripts/README.md]
date: 2026-12-08
status: absorbed
absorbed_by: "design/tech/sveltekit.md#why"
asked_again: []
cited: []
---

# D-0166 Since S-0096, web's and steward's npm test runs svelte-check first through pretest, and scripts/check-type-tiers.sh fails the test tier when an npm project's npm test leaves its check script out

I-0009 recorded that no test tier type-checked web or steward: `scripts/test.sh` ran their vitest and Playwright suites, never `svelte-check`, so a type error in either app reached main unseen.

S-0096 (accepted 2026-12-08) fixed it. I-0009's recorded fix: "web's and steward's package.json now have \"pretest\": \"npm run check\", so npm test (and with it scripts/test.sh, flai test, make test, and the close-out) runs svelte-check before vitest and Playwright; scripts/check-type-tiers.sh, which scripts/test.sh runs before every tier, fails the test tier when an npm project's npm test leaves its check script out, and scripts/check-type-tiers.test.sh reproduces the cause."

So a type error in web or steward now fails `flai test` and the close-out. A new npm project with a `check` script must reach it from its `npm test`, or every tier fails. This is the type-check counterpart of `scripts/check-e2e-tiers.sh` (D-0065).

S-0096's narrative records under Decisions that both apps were clean when the guard landed: "svelte-check reported 0 errors and 0 warnings in both web and steward, so T-0401 and T-0403 changed only package.json." A `svelte-check` finding after that date is new, not inherited.

Source: I-0009, S-0096 (`wip/archive/agents/S-0096.md` § Decisions).
