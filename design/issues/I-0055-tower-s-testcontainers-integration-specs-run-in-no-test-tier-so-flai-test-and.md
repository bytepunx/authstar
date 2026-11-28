---
id: I-0055
title: Tower's testcontainers integration specs run in no test tier, so flai test and the close-out never run them
class: efficiency
status: open
count: 1
cost: 5m
first_reported: 2026-11-28T05:24:43Z
last_reported: 2026-11-28T05:24:43Z
updated: 2026-11-28T22:01:16Z
---

# I-0055 Tower's testcontainers integration specs run in no test tier, so flai test and the close-out never run them

## Description
Tower's testcontainers integration specs run in no test tier, so flai test and the close-out never run them

## Instances

### 2026-11-28T05:24:43Z
Story: S-0053.
T-0232 added tower/spec/integration/readiness.integration.spec.ts, the reproduction of I-0051. flai test on it ran only the `tower` tier (scripts/test.sh tower, npm test: behavior and e2e). No tier in system-flow.yaml runs `npm run test:integration`, so the sub-agent ran it by hand (11 of 11 passed in 12.2 s), and the close-out will not run it. A tier for the Node services' integration specs (Docker needed) would let flai test and the close-out run them.

## Remediation

Story S-0064 remediates this issue, created from it at 2026-11-28T22:01:16Z.
