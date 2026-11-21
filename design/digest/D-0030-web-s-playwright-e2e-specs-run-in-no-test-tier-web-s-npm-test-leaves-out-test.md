---
id: D-0030
title: "web's Playwright e2e specs run in no test tier: web's npm test leaves out test:e2e, so check web/e2e with npm run test:e2e by hand"
kind: decision
sources: [S-0011, I-0017, S-0022]
topics: [testing, web, sveltekit, tooling]
paths: [web/package.json, web/e2e, scripts/test.sh, scripts/check-e2e-tiers.sh, design/issues/I-0017-web-s-playwright-e2e-specs-run-in-no-test-tier-so-flai-test-and-the-close-out.md]
date: 2026-11-09
status: active
absorbed_by: ""
asked_again: []
cited: [S-0007, S-0022, T-0118, T-0119, TH-0038]
---

# D-0030 web's Playwright e2e specs run in no test tier: web's npm test leaves out test:e2e, so check web/e2e with npm run test:e2e by hand

Stale since S-0022 was accepted on 2026-11-21: web's `npm test` now runs `test:e2e`, so `flai test` and the close-out run `web/e2e`, and `scripts/check-e2e-tiers.sh` keeps it so (D-0065). Rely on D-0065, not this entry. S-0022's narrative asked for this: "D-0030 (run web's e2e by hand) and the exception in D-0011 are stale once S-0022 lands."

Before S-0022, web's `npm test` ran `test:behavior`, `test:components`, and `test:integration`. It did not run `test:e2e`, which is `playwright test` after `build:widgets`. `scripts/test.sh` runs each project's `npm test`, so neither `flai test` nor the close-out ran `web/e2e`. That made web an exception to D-0011.

S-0011 recorded this in its narrative's Decisions: "`web`'s `npm test` leaves out `test:e2e`, so neither `flai test` nor the close-out runs `web/e2e`." Its e2e Done-when lines, for T-0032, T-0033, and T-0035, were checked by running `npm run test:e2e` in `web` once, by hand. The narrative notes that this departs from `delegation.md`, because flai had no tier to run it through. The defect was I-0017, which S-0022 closed.

Source: S-0011, I-0017, S-0022.
