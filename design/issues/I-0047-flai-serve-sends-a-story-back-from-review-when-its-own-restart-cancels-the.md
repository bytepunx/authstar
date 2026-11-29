---
id: I-0047
title: flai serve sends a story back from review when its own restart cancels the story's kluster checks
class: defect
status: closed
count: 2
cost: 10m
first_reported: 2026-11-21T17:37:11Z
last_reported: 2026-11-21T18:05:33Z
updated: 2026-11-29T08:09:26Z
---

# I-0047 flai serve sends a story back from review when its own restart cancels the story's kluster checks

## Description
flai serve sends a story back from review when its own restart cancels the story's kluster checks

## Instances

### 2026-11-21T17:37:11Z
Story: S-0027.
S-0027's review checks against s-0027 at f224550 started at 2026-11-21T17:35:24Z. The golden path had passed step 1 when flai serve auto-upgraded flai from 1.108.0 to 1.109.0 at 17:36:41Z and restarted. The restart cancelled the run (golden-path exit -1, outcome cancelled). serve logged it as "kluster checks failed", sent S-0027 back to in-progress on TH-0083, and started its agent again. The same restart stopped another project's close-out job (S-0810). Nothing in the story failed: a run cancelled by serve's own shutdown should be run again, not counted as a failure. Remedy here: ask for the deploy and checks again with kluster_deploy.

### 2026-11-21T18:05:33Z
Story: S-0030.
flai serve's restart at 2026-11-21T18:05:19Z killed S-0030's kluster deploy job S-0030-deploy-20261121T180406Z at a99b930, four seconds earlier, mid `docker save` in the load step ("signal: killed"). This time it was a deploy, not a checks run. All eight builds had passed, and the deploy had to be asked for again.

## Remediation

Story S-0045 remediates this issue, created from it at 2026-11-21T17:43:52Z.
Closed 2026-11-29T08:09:26Z: Transferred to the system-flow project on 2026-11-29 as its I-0431, with draft story S-0862, carrying this issue's instances. The defect is in flai, so it is fixed there, not here.
