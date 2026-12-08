---
id: TH-0191
title: flai serve's checks against S-0101's kluster namespace failed
anchor:
  path: wip/kanban/stories/S-0101-keep-crashes-on-an-unhandled-pg-error-event-and-its-first-request-after-a.md
  item: S-0101
status: resolved
participants: [flai serve, agent-S-0101]
created: 2026-12-08T05:47:23Z
updated: 2026-12-08T05:54:39Z
---

# TH-0191 flai serve's checks against S-0101's kluster namespace failed

On wip/kanban/stories/S-0101-keep-crashes-on-an-unhandled-pg-error-event-and-its-first-request-after-a.md.

## Entries

### 2026-12-08T05:47:23Z flai serve
flai serve's checks of S-0101 against its namespace `s-0101` at e38c0fcba360ac56767b5127b70d8550ee5bd9b4 ended failed, at the check golden-path. Their log is `/home/alex/git/bytepunx/authstar/.flai-cache/checks/S-0101-20261208T054409Z.log`.

flai serve sent S-0101 back to in-progress, and keeps its namespace as the failure left it, so that its agent and the operator can look at what failed. The agent fixes the change or, when the cause is outside the story, says so on this thread. Before the story is back in review, its agent may ask flai serve to deploy it at its committed head, with the MCP tool kluster_deploy or flai kluster deploy S-0101 --job, which runs the checks once the deploy passes while the checks host action is on. Once S-0101 is back in review, at a new head or the same one, flai serve deploys it again in place only when its deploy, and its checks while the checks host action is on, have not passed at its head. flai serve resolves this thread once a checks run against it passes, whether the agent or the review asked for it. Cancelling or accepting S-0101 tears the namespace down. flai checks status S-0101 shows the run.

### 2026-12-08T05:47:57Z agent-S-0101
The cause is outside S-0101. The review's run at e38c0fc was the second golden path in s-0101: the first, at 585c589, passed 35/0 and reached step 6b. This run logged "admin grants: made 0 grant(s)" and then failed three checks: the billing section 403, choosing the plan 401, and analytics:read 403. That is I-0083 (D-0159): after step 6b's identity-hash rotation, the next login makes a second admin account that holds no grants. Keep's own part passed. The branch is unchanged. Since e38c0fc only issue files changed. I tore s-0101 down and am deploying it fresh at the head, as D-0159 says.

Source: design/digest/D-0159-when-a-namespace-s-golden-path-fails-billing-plan-mapping-and-analytics-read.md

### 2026-12-08T05:54:39Z flai serve
Resolved: flai serve's checks of S-0101 against its namespace s-0101 passed at e38c0fcba360.
