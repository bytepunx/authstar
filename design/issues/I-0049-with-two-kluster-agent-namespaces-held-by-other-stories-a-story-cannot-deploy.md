---
id: I-0049
title: With two kluster agent namespaces held by other stories, a story cannot deploy before review
class: efficiency
status: closed
count: 4
cost: 10m
first_reported: 2026-11-28T00:37:45Z
last_reported: 2026-12-17T04:53:32Z
updated: 2026-12-17T09:10:24Z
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

### 2026-12-17T04:53:32Z
Story: S-0112.
Found by S-0112 in `flai kluster deployments --json --with-limit`, on a flai that carries system-flow S-0896 (ADR-0349). S-0102's deploy request at 2026-12-16T03:26:00Z was refused: S-0105 (pulled within the limit) and S-0117 held both agent namespaces. S-0117 and S-0102 had each been sent back from review for a failed golden-path check (03:06:04Z and 03:20:09Z), which put three stories in progress against a limit of 2. Neither kept its review namespace. Each agent tore it down (S-0117 at 03:23:38Z, S-0102 at 03:24:41Z) because a redeploy in place is a namespace's second golden-path run, which I-0092 fails. A fresh deploy counts under ADR-0349, so S-0117's counted and S-0102's was refused. S-0102's fix was left to the review's deploy. ADR-0349's exemption holds only for a namespace kept from review. While I-0092 stands, a story sent back for a failed check gives that namespace up.

## Remediation

Story S-0092 remediates this issue, created from it at 2026-12-05T23:39:35Z.

Story S-0112 remediates this issue, created from it at 2026-12-09T01:07:18Z.
Closed 2026-12-17T09:10:24Z: Fixed in flai by system-flow S-0896 (accepted 2026-12-09), which closed system-flow I-0453 under ADR-0349. A story's kluster namespace kept from review across a send-back no longer counts against `kluster.agent_namespaces`. `TestStoriesSentBackFromReviewDoNotCountAgainstTheLimit` in `flai/internal/serve` reproduces the fault and fails without the fix. The host's flai 1.127.1 (commit 411d78eae) contains S-0896's 48c288375, and `flai kluster deployments --json --with-limit` answers the `kept` list (S-0112). The one refusal after the fix (S-0102, 2026-12-16T03:26Z) came through I-0092. A story sent back for a failed golden-path check tears its namespace down to avoid a second run, and the fresh namespace counts by ADR-0349's design. That trigger is tracked under I-0092, remediated by S-0122 (operator, TH-0270).
