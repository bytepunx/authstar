---
id: I-0108
title: flai guard refuses a task sub-agent's sh run of a script under its own task that holds git commands, even read-only ones, so the sub-agent cannot run its own test
class: efficiency
status: open
count: 2
cost: 4m
first_reported: 2026-12-16T05:25:45Z
last_reported: 2026-12-16T06:15:10Z
updated: 2026-12-16T06:15:10Z
---

# I-0108 flai guard refuses a task sub-agent's sh run of a script under its own task that holds git commands, even read-only ones, so the sub-agent cannot run its own test

## Description
flai guard refuses a task sub-agent's sh run of a script under its own task that holds git commands, even read-only ones, so the sub-agent cannot run its own test

## Instances

### 2026-12-16T05:25:45Z
Story: S-0108.
S-0108's T-0447 sub-agent wrote scripts/check-accepted-landed.sh and its test, then flai guard refused it `sh scripts/check-accepted-landed.test.sh` (the test's `git init` in a mktemp directory) and `sh scripts/check-accepted-landed.sh` (`git for-each-ref`, `git cherry`, read-only). It also refused a chained `chmod +x`. The sub-agent handed back an untested script; the story's agent ran the test and found a bug (git cherry-pick has no -q) the sub-agent would have caught. flai test selected no tier for the new paths until the next task wired them, so it gave no evidence either.

### 2026-12-16T06:15:10Z
Story: S-0115.
S-0115's T-0491 sub-agent was refused a read-only `git show main:scripts/kluster-deploy.sh`, which git.md prescribes for showing a new test fails without the change. It copied main's files from the main checkout instead, so the proof held, at a few minutes' cost.

## Remediation

Story S-0128 remediates this issue, created from it at 2026-12-16T05:57:47Z.
