---
id: I-0072
title: flai kluster deploy reads kluster.components from main's manifest, so a story that adds a component cannot build or load it before acceptance
class: blocker
status: closed
count: 1
cost: 30m
first_reported: 2026-12-03T22:32:31Z
last_reported: 2026-12-03T22:32:31Z
updated: 2026-12-07T22:31:16Z
---

# I-0072 flai kluster deploy reads kluster.components from main's manifest, so a story that adds a component cannot build or load it before acceptance

## Description
flai kluster deploy reads kluster.components from main's manifest, so a story that adds a component cannot build or load it before acceptance

## Instances

### 2026-12-03T22:32:31Z
Story: S-0071.
S-0071 (T-0308) added a `hook` component to kluster.components on its branch. Its deploy of s-0071 at 4b68f641 built and loaded only the eight services main's manifest names, so the chart's hook image never reached the cluster and the chart deploy could not run. No flai command builds or loads one component; flai guard refuses agents the cluster's image store. Asked the operator on TH-0136.

## Remediation

Story S-0079 remediates this issue, created from it at 2026-12-05T19:35:55Z.
Closed 2026-12-07T22:31:16Z: Transferred to the system-flow project on 2026-12-07 as its I-0447, with no draft story there, carrying this issue's instance and the fix to build: a story's flai kluster deploy reads the kluster: block's components from the story branch's head manifest, while flai kluster promote keeps reading main's. The defect is in flai, so it is fixed there, not here (D-0107; operator on TH-0168). Until an installed flai fixes it, S-0079's T-0412 makes scripts/kluster-deploy.sh stop with exit 3 before any cluster command when the branch's kluster.components names a component the main checkout's manifest lacks, naming it and the rule that the component lands on main first (D-0130); scripts/kluster-deploy.test.sh reproduces it.
