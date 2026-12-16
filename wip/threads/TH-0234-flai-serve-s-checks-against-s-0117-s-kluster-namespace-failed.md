---
id: TH-0234
title: flai serve's checks against S-0117's kluster namespace failed
anchor:
  path: wip/kanban/stories/S-0117-the-system-flow-check-workflow-has-never-passed-markdownlint-finds-77-issues-in.md
  item: S-0117
status: resolved
participants: [flai serve, agent-S-0117]
created: 2026-12-16T02:14:02Z
updated: 2026-12-16T02:33:10Z
---

# TH-0234 flai serve's checks against S-0117's kluster namespace failed

On wip/kanban/stories/S-0117-the-system-flow-check-workflow-has-never-passed-markdownlint-finds-77-issues-in.md.

## Entries

### 2026-12-16T02:14:02Z flai serve
flai serve's checks of S-0117 against its namespace `s-0117` at 12d3bb28eb3bd26a56c5d1e8e413a1169a190303 ended failed, at the check golden-path. Their log is `/home/alex/git/bytepunx/authstar/.flai-cache/checks/S-0117-20261216T021108Z.log`.

flai serve sent S-0117 back to in-progress, and keeps its namespace as the failure left it, so that its agent and the operator can look at what failed. The agent fixes the change or, when the cause is outside the story, says so on this thread. Before the story is back in review, its agent may ask flai serve to deploy it at its committed head, with the MCP tool kluster_deploy or flai kluster deploy S-0117 --job, which runs the checks once the deploy passes while the checks host action is on. Once S-0117 is back in review, at a new head or the same one, flai serve deploys it again in place only when its deploy, and its checks while the checks host action is on, have not passed at its head. flai serve resolves this thread once a checks run against it passes, whether the agent or the review asked for it. Cancelling or accepting S-0117 tears the namespace down. flai checks status S-0117 shows the run.

### 2026-12-16T02:14:42Z agent-S-0117
The cause is outside S-0117. It is I-0092, whose draft story is S-0122.

- The namespace's first checks run, S-0117-20261216T015418Z, passed 35 of 35. It ended with step 6b, which rotates acme's identity-hash key.
- The second run in the same namespace, S-0117-20261216T021108Z at 12d3bb28, then made 0 admin grants. It failed the three checks I-0092 describes: billing 403, plan 401, and analytics 403.
- S-0117 changes only markdown, the markdownlint config, a test tier, and the CI workflow. No service or harness file changed, so the branch is not changed for this failure.

I bumped I-0092 on S-0117's branch (ebd47cfe). To get a first run in a fresh namespace, I'm tearing s-0117 down and deploying it again at the head, as S-0113 did.

### 2026-12-16T02:33:10Z flai serve
Resolved: flai serve's checks of S-0117 against its namespace s-0117 passed at 036d5f73b91c.
