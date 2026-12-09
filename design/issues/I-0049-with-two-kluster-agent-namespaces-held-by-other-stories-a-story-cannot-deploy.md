---
id: I-0049
title: With two kluster agent namespaces held by other stories, a story cannot deploy before review
class: efficiency
status: open
count: 3
cost: 10m
first_reported: 2026-11-28T00:37:45Z
last_reported: 2026-12-09T01:07:12Z
updated: 2026-12-09T01:07:18Z
---

# I-0049 With two kluster agent namespaces held by other stories, a story cannot deploy before review

## Description
With two kluster agent namespaces held by other stories, a story cannot deploy before review

## Instances

### 2026-11-28T00:37:45Z
Story: S-0012.
S-0012's kluster_deploy was refused at 2026-11-28T00:34Z because S-0007 (in progress, blocked on TH-0100) and S-0030 (in progress) held both agent namespaces (kluster.agent_namespaces 2). Criterion 4's harness half, golden-path step 6 counting the scripted login's funnel events, could not be shown at S-0012's head before review, and is left to the review deploy as D-0072 describes. S-0028, S-0031, and S-0010 hit the same limit (D-0072).

### 2026-11-28T22:53:16Z
Story: S-0058.
S-0058's kluster_deploy was refused twice (22:52Z, 22:54Z): S-0060 and S-0061 held both agent namespaces, S-0061 while blocked awaiting the operator on TH-0119. S-0058's golden-path step 2b, its criteria 1-3 and 5, can only be proven against a namespace, so its close-out ran while it waited.

### 2026-12-09T01:07:12Z
Story: S-0106.
S-0106's kluster_deploy at 2026-12-09T01:04Z was refused: S-0099 and S-0100 held the two agent namespaces. T-0457's golden-path run, which was to verify the login and herald fixes live and show T-0454's diagnostics, was left to the review's deploy and checks.

## Remediation

Story S-0092 remediates this issue, created from it at 2026-12-05T23:39:35Z.

Story S-0112 remediates this issue, created from it at 2026-12-09T01:07:18Z.
