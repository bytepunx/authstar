---
id: I-0003
title: S-0002 was accepted and archived but its CI and test-tier commits never reached main
class: defect
status: open
count: 1
cost: 20m
first_reported: 2026-11-06T17:50:53Z
last_reported: 2026-11-06T17:50:53Z
updated: 2026-11-06T17:50:53Z
---

# I-0003 S-0002 was accepted and archived but its CI and test-tier commits never reached main

## Description
S-0002 was accepted and archived but its CI and test-tier commits never reached main

## Instances

### 2026-11-06T17:50:53Z
Story: S-0008.
S-0008's `flai test` runs passed in milliseconds and ran nothing. On main, `scripts/test.sh` is still the template placeholder ("no tests configured yet"), and `system-flow.yaml` declares no test tiers. S-0002's commit 1b28770 ("root CI runs every component's tests") gave test.sh, integration.sh, smoke.sh, install.sh and .github/workflows/ci.yml real bodies, but it exists only on story/S-0002 and origin/story/S-0002. Main holds only e34a1c3 "[S-0002] accept and archive". So no story branched from main since then can test its code through flai test or make test, and the close-out's test step passes vacuously. No component has node_modules installed either.

## Remediation
