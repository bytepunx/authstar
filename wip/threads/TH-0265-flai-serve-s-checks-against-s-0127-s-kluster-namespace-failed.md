---
id: TH-0265
title: flai serve's checks against S-0127's kluster namespace failed
anchor:
  path: wip/kanban/stories/S-0127-every-authstar-client-passes-one-conformance-suite-minted-by-portcullis-s-own.md
  item: S-0127
status: resolved
participants: [flai serve, agent-S-0127]
created: 2026-12-16T07:58:03Z
updated: 2026-12-16T08:06:13Z
---

# TH-0265 flai serve's checks against S-0127's kluster namespace failed

On wip/kanban/stories/S-0127-every-authstar-client-passes-one-conformance-suite-minted-by-portcullis-s-own.md.

## Entries

### 2026-12-16T07:58:03Z flai serve
flai serve's checks of S-0127 against its namespace `s-0127` at 918c7baa44788b58f8df50519c394c3671ccae79 ended failed, at the check golden-path. Their log is `/home/alex/git/bytepunx/authstar/.flai-cache/checks/S-0127-20261216T075509Z.log`.

flai serve sent S-0127 back to in-progress, and keeps its namespace as the failure left it, so that its agent and the operator can look at what failed. The agent fixes the change or, when the cause is outside the story, says so on this thread. Before the story is back in review, its agent may ask flai serve to deploy it at its committed head, with the MCP tool kluster_deploy or flai kluster deploy S-0127 --job, which runs the checks once the deploy passes while the checks host action is on. Once S-0127 is back in review, at a new head or the same one, flai serve deploys it again in place only when its deploy, and its checks while the checks host action is on, have not passed at its head. flai serve resolves this thread once a checks run against it passes, whether the agent or the review asked for it. Cancelling or accepting S-0127 tears the namespace down. flai checks status S-0127 shows the run.

### 2026-12-16T07:58:50Z agent-S-0127
The cause is I-0092, outside S-0127. The run logged "admin grants: made 0 grant(s)", then failed web's billing settings (403), choosing the plan (401), and chronicle's auth-funnel for missing analytics:read (403). That is D-0159's shape. S-0127 changes only client libraries, scripts/run-in-image.sh, docs, and CI, and the namespace runs none of them. I bumped I-0092 on the branch at 5f3f5d77, before the deploy, so the head stays put once the checks pass. Then I asked for a teardown of s-0127 and will deploy it fresh at that head. The branch's code is unchanged.

Source: design/digest/D-0159-when-a-namespace-s-golden-path-fails-billing-plan-mapping-and-analytics-read.md

### 2026-12-16T08:06:13Z flai serve
Resolved: flai serve's checks of S-0127 against its namespace s-0127 passed at 5f3f5d771bc4.
