---
id: I-0115
title: steward's stuck-erasure-requests e2e spec fails at its connect step under host load, in a close-out of a story that does not change steward
class: defect
status: open
count: 1
cost: 10m
first_reported: 2026-12-18T00:41:06Z
last_reported: 2026-12-18T00:41:06Z
updated: 2026-12-18T17:23:30Z
---

# I-0115 steward's stuck-erasure-requests e2e spec fails at its connect step under host load, in a close-out of a story that does not change steward

## Description
steward's stuck-erasure-requests e2e spec fails at its connect step under host load, in a close-out of a story that does not change steward

## Instances

### 2026-12-18T00:41:06Z
Story: S-0132.
S-0132's close-out (job S-0132-20261218T003505Z, commit 1a85a17) failed the steward tier on one test: `[chromium] tests/e2e/stuck-erasure-requests.spec.ts:66 › Stuck Erasure Requests (Story 004) › links each tenant to its operator page`. It failed in connectAndOpenStuck at line 13, the `getByLabel('Acting as')` step. The other 32 tests passed. S-0132 changes nothing in steward; the tier ran because the story changed scripts/test.sh. The same tier passed in S-0132's close-out at fdfa697 an hour earlier, and other stories' agents were working on the host during this run. The job log kept no further error text.

## Remediation

Story S-0143 remediates this issue, created from it at 2026-12-18T17:23:30Z.
