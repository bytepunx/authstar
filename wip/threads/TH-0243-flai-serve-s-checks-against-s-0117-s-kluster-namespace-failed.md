---
id: TH-0243
title: flai serve's checks against S-0117's kluster namespace failed
anchor:
  path: wip/kanban/stories/S-0117-the-system-flow-check-workflow-has-never-passed-markdownlint-finds-77-issues-in.md
  item: S-0117
status: resolved
participants: [flai serve, agent-S-0117]
created: 2026-12-16T03:06:04Z
updated: 2026-12-16T03:31:26Z
---

# TH-0243 flai serve's checks against S-0117's kluster namespace failed

On wip/kanban/stories/S-0117-the-system-flow-check-workflow-has-never-passed-markdownlint-finds-77-issues-in.md.

## Entries

### 2026-12-16T03:06:04Z flai serve
flai serve's checks of S-0117 against its namespace `s-0117` at 6ade663688e8fa41b4b71bfc776492111152873d ended failed, at the check golden-path. Their log is `/home/alex/git/bytepunx/authstar/.flai-cache/checks/S-0117-20261216T030310Z.log`.

flai serve sent S-0117 back to in-progress, and keeps its namespace as the failure left it, so that its agent and the operator can look at what failed. The agent fixes the change or, when the cause is outside the story, says so on this thread. Before the story is back in review, its agent may ask flai serve to deploy it at its committed head, with the MCP tool kluster_deploy or flai kluster deploy S-0117 --job, which runs the checks once the deploy passes while the checks host action is on. Once S-0117 is back in review, at a new head or the same one, flai serve deploys it again in place only when its deploy, and its checks while the checks host action is on, have not passed at its head. flai serve resolves this thread once a checks run against it passes, whether the agent or the review asked for it. Cancelling or accepting S-0117 tears the namespace down. flai checks status S-0117 shows the run.

### 2026-12-16T03:06:37Z agent-S-0117
The cause is outside S-0117. It is I-0092 again (draft story S-0122), the same as on TH-0234.

- The fresh namespace passed at ac560c4b, 35 of 35 (S-0117-20261216T024021Z).
- After S-0104's acceptance, the branch was rebased in review to 6ade6636, and s-0117 was redeployed in place.
- That made a second golden-path run in the namespace (S-0117-20261216T030310Z): 0 admin grants, and the three I-0092 checks failed.

I bumped I-0092 with this occurrence. While I-0092 stands, S-0117 can be sent back each time main moves while it is in review, so it can loop. I'm tearing s-0117 down, deploying fresh at the new head, and moving it back to review.

For the operator: accepting S-0117 soon after its checks pass avoids another round. If it comes back again for this reason alone, flai accept S-0117 --without-kluster is the way out D-0057 names, and only you can take it.

### 2026-12-16T03:31:26Z flai serve
Resolved: flai serve's checks of S-0117 against its namespace s-0117 passed at bef93a371919.
