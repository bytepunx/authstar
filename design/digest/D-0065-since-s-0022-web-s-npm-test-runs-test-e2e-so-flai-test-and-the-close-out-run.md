---
id: D-0065
title: "Since S-0022, web's npm test runs test:e2e, so flai test and the close-out run web/e2e; scripts/check-e2e-tiers.sh fails the test tier when any project's npm test leaves its e2e out"
kind: decision
sources: [S-0022, I-0017]
topics: [testing, web, sveltekit, tooling]
paths: [web/package.json, web/e2e, web/TESTING.md, scripts/check-e2e-tiers.sh, scripts/test.sh, scripts/install.sh]
date: 2026-11-21
status: active
absorbed_by: ""
asked_again: []
cited: [S-0064, S-0096, T-0271, T-0404, TH-0118, TH-0163]
---

# D-0065 Since S-0022, web's npm test runs test:e2e, so flai test and the close-out run web/e2e; scripts/check-e2e-tiers.sh fails the test tier when any project's npm test leaves its e2e out

S-0022 (accepted 2026-11-21) closed I-0017. Web's `npm test` now runs `test:behavior`, `test:components`, `test:integration`, and `test:e2e`, so web's Playwright specs run wherever `scripts/test.sh web` runs: `make test`, `flai test` on web's paths, the close-out, and CI. `test:all` stays as an alias of `npm test`, as the other Node projects have one. `pretest:e2e` builds the widget bundle first, and the tier needs Playwright's chromium, which `make install` installs for steward and web.

`scripts/test.sh` runs `scripts/check-e2e-tiers.sh` before it selects projects. The check fails the tier when a project with an e2e script leaves it out of its `npm test` again, as web's did. `web/TESTING.md` says the same.

S-0022's narrative, under Decisions, says this for the curator: "D-0030 (run web's e2e by hand) and the exception in D-0011 are stale once S-0022 lands: web's npm test runs test:e2e, and scripts/check-e2e-tiers.sh keeps every project's e2e in its npm test." So no story checks `web/e2e` by hand any more. D-0030 records how it was before.

Source: S-0022, I-0017.
