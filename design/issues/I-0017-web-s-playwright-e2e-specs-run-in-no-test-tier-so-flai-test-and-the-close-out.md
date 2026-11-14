---
id: I-0017
title: Web's Playwright e2e specs run in no test tier, so flai test and the close-out never run web/e2e
class: defect
status: closed
count: 1
cost: 10m
first_reported: 2026-11-09T07:17:15Z
last_reported: 2026-11-09T07:17:15Z
updated: 2026-11-14T11:25:04Z
---

# I-0017 Web's Playwright e2e specs run in no test tier, so flai test and the close-out never run web/e2e

## Description
Web's Playwright e2e specs run in no test tier, so flai test and the close-out never run web/e2e

## Instances

### 2026-11-09T07:17:15Z
Story: S-0011.
`scripts/test.sh` runs each project's `npm test`. Web's `npm test` is behavior, components, and integration, and leaves out `test:e2e`. Steward's includes it. No other script runs web's e2e, so S-0011's T-0035 spec and the e2e checks of T-0032 and T-0033 have to be run by hand with `npm run test:e2e` in `web`.

## Remediation

Story S-0022 remediates this issue, created from it at 2026-11-09T09:04:34Z.
Closed 2026-11-14T11:25:04Z: S-0022: web's `npm test` now ends with `npm run test:e2e`, so `scripts/test.sh`, and with it `flai test`, the close-out, and CI, runs web/e2e (T-0118). `scripts/check-e2e-tiers.sh` runs first in `scripts/test.sh` and fails, naming the project, when an npm project's `npm test` never reaches its `test:e2e` (T-0116). Web's e2e picks free ports per run and never reuses a running server (T-0115), and `make install` and CI install Playwright's chromium for steward and web (T-0117).
