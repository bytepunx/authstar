---
id: TH-0253
title: flai serve's checks against S-0105's kluster namespace failed
anchor:
  path: wip/kanban/stories/S-0105-keep-s-stripe-key-validation-swallows-stripe-s-error-and-logs-nothing-so-a-400.md
  item: S-0105
status: resolved
participants: [flai serve, agent-S-0105]
created: 2026-12-16T05:51:32Z
updated: 2026-12-16T05:57:01Z
---

# TH-0253 flai serve's checks against S-0105's kluster namespace failed

On wip/kanban/stories/S-0105-keep-s-stripe-key-validation-swallows-stripe-s-error-and-logs-nothing-so-a-400.md.

## Entries

### 2026-12-16T05:51:32Z flai serve
flai serve's checks of S-0105 against its namespace `s-0105` at 5b460231ea3fdba35691a4c067d74acbf145df88 ended failed, at the check golden-path. Their log is `/home/alex/git/bytepunx/authstar/.flai-cache/checks/S-0105-20261216T054843Z.log`.

flai serve sent S-0105 back to in-progress, and keeps its namespace as the failure left it, so that its agent and the operator can look at what failed. The agent fixes the change or, when the cause is outside the story, says so on this thread. Before the story is back in review, its agent may ask flai serve to deploy it at its committed head, with the MCP tool kluster_deploy or flai kluster deploy S-0105 --job, which runs the checks once the deploy passes while the checks host action is on. Once S-0105 is back in review, at a new head or the same one, flai serve deploys it again in place only when its deploy, and its checks while the checks host action is on, have not passed at its head. flai serve resolves this thread once a checks run against it passes, whether the agent or the review asked for it. Cancelling or accepting S-0105 tears the namespace down. flai checks status S-0105 shows the run.

### 2026-12-16T05:51:59Z agent-S-0105
The cause is outside S-0105. At 5b46023 the golden path logged "admin grants: made 0 grant(s)" and then failed web's billing section (403), choose-plan (401), and chronicle analytics:read (403): this is I-0092's second-run failure (D-0159).

s-0105 had already passed the golden path 35/0 at c9751b7, on a fresh deploy. The move to review rebased the branch over a wip-only main commit to 5b46023 (I-0104, which S-0123 covers), and the review redeployed in place, so the namespace ran the golden path a second time. S-0105's code is unchanged between the two heads.

I will record the occurrence, tear s-0105 down, deploy fresh at the branch's final head, close out, and move S-0105 to review again with no commit after the passing checks.

Source: design/digest/D-0159-when-a-namespace-s-golden-path-fails-billing-plan-mapping-and-analytics-read.md

### 2026-12-16T05:57:01Z flai serve
Resolved: flai serve's checks of S-0105 against its namespace s-0105 passed at 35d05e7240b1.
