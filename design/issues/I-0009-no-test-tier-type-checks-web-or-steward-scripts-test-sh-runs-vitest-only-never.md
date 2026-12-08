---
id: I-0009
title: "No test tier type-checks web or steward: scripts/test.sh runs vitest only, never svelte-check"
class: defect
status: closed
count: 1
cost: 5m
first_reported: 2026-11-06T18:27:17Z
last_reported: 2026-11-06T18:27:17Z
updated: 2026-12-08T08:37:28Z
---

# I-0009 No test tier type-checks web or steward: scripts/test.sh runs vitest only, never svelte-check

## Description
No test tier type-checks web or steward: scripts/test.sh runs vitest only, never svelte-check

## Instances

### 2026-11-06T18:27:17Z
Story: S-0008.
S-0002's `scripts/test.sh` runs each npm project's `npm test`. For keep that runs `tsc` first (`pretest: npm run build`), so its types are checked. Web's `npm test` is `test:behavior && test:components && test:integration`, all vitest, which strips types without checking them, and nothing runs web's `npm run check` (`svelte-kit sync && svelte-check`). So a type error in a web route, form, or client passes `flai test`, `make test`, and the close-out. S-0008 changed web's plan-mapping form and keep client, and ran `npm run check` in web once by hand to cover them: 0 errors, 0 warnings in 687 files. Steward is a SvelteKit app too and probably has the same gap; unchecked.

## Remediation

Story S-0096 remediates this issue, created from it at 2026-12-05T23:51:14Z.
Closed 2026-12-08T08:37:28Z: S-0096: web's and steward's package.json now have "pretest": "npm run check", so npm test (and with it scripts/test.sh, flai test, make test, and the close-out) runs svelte-check before vitest and Playwright; scripts/check-type-tiers.sh, which scripts/test.sh runs before every tier, fails the test tier when an npm project's npm test leaves its check script out, and scripts/check-type-tiers.test.sh reproduces the cause.
