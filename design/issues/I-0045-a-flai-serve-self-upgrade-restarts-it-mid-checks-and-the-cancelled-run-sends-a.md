---
id: I-0045
title: A flai serve self-upgrade restarts it mid-checks, and the cancelled run sends a passing story back from review as failed
class: defect
status: closed
count: 1
cost: 15m
first_reported: 2026-11-18T13:22:52Z
last_reported: 2026-11-18T13:22:52Z
updated: 2026-11-29T08:09:27Z
---

# I-0045 A flai serve self-upgrade restarts it mid-checks, and the cancelled run sends a passing story back from review as failed

## Description
A flai serve self-upgrade restarts it mid-checks, and the cancelled run sends a passing story back from review as failed

## Instances

### 2026-11-18T13:22:52Z
Story: S-0028.
S-0028: at 2026-11-18T13:22:22Z flai serve asked flai host to upgrade 1.107.2 to 1.108.0 and restarted. That cancelled S-0028's review checks against s-0028 at 210eef6 during golden-path step 5, after steps 1-4b had passed (log ~/.flai/serve/checks/S-0028-20261118T132105Z.log, exit -1). It also stopped S-0027's close-out job. flai serve logged the cancel as "kluster checks failed", sent S-0028 back to in-progress, and opened TH-0082, though nothing in the story had failed. Re-running needs a new deploy and checks run and another trip through review.

## Remediation

Story S-0047 remediates this issue, created from it at 2026-11-27T23:23:54Z.
Closed 2026-11-29T08:09:27Z: Transferred to the system-flow project on 2026-11-29 as its I-0431, with draft story S-0862, carrying this issue's instances. The defect is in flai, so it is fixed there, not here. It is the same defect as I-0047.
