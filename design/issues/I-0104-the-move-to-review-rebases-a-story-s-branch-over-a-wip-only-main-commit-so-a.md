---
id: I-0104
title: The move to review rebases a story's branch over a wip-only main commit, so a namespace the agent deployed and checked at the old head is redeployed in place and its second golden-path run fails on I-0092
class: efficiency
status: open
count: 3
cost: 33m
first_reported: 2026-12-16T00:26:18Z
last_reported: 2026-12-17T05:00:04Z
updated: 2026-12-17T05:00:04Z
---

# I-0104 The move to review rebases a story's branch over a wip-only main commit, so a namespace the agent deployed and checked at the old head is redeployed in place and its second golden-path run fails on I-0092

## Description
The move to review rebases a story's branch over a wip-only main commit, so a namespace the agent deployed and checked at the old head is redeployed in place and its second golden-path run fails on I-0092

## Instances

### 2026-12-16T00:26:18Z
Story: S-0116.
S-0116 tore s-0116 down and deployed it fresh at 4b1215a3; deploy and checks passed (S-0116-20261216T001537Z), and the close-out passed at the same commit. Main's only commit beyond the branch was 375f65ca, which changes wip/agents/index.md alone and which the close-out passes over. The agent moved S-0116 to review at 00:19:03Z; at 00:19:10Z the branch was rebased onto 375f65ca (reflog: rebase (finish) onto 375f65ca), giving head 75c94781. The deploy no longer counted as at the head, so the review redeployed s-0116 in place, and the namespace's second golden-path run (S-0116-20261216T002258Z) failed I-0092's three checks: billing settings 403, plan 401, analytics 403. A wip-only commit on main changes nothing a deploy builds, yet costs a redeploy, and with I-0092 open a failed review and another teardown.

### 2026-12-16T05:52:05Z
Story: S-0105.
S-0105: the close-out and a fresh deploy's checks passed at c9751b7 (35/0). The move to review rebased the branch over a wip-only main commit to 5b46023, the review redeployed s-0105 in place, and that second golden-path run failed 24/3 on I-0092. flai sent S-0105 back on TH-0253; its agent tore the namespace down and deployed fresh again.

### 2026-12-17T05:00:04Z
Story: S-0109.
S-0109's own deploy and golden path passed in s-0109 at d515132 (26/0). The move to review rebased story/S-0109 onto main (4f8838e) and flai serve redeployed s-0109 in place; that second golden-path run failed 3 of 27 checks, billing (403 on /billing/stripe-config, 401 choosing the plan) and analytics (403 missing analytics:read), as I-0092 predicts after step 6b's identity-hash rotation. flai sent S-0109 back on TH-0271; it is torn down and deployed fresh to clear it. S-0109 changes no code those checks reach.

## Remediation

Story S-0123 remediates this issue, created from it at 2026-12-16T00:37:30Z.
