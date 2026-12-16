---
id: TH-0233
title: flai serve's checks against S-0116's kluster namespace failed
anchor:
  path: wip/kanban/stories/S-0116-portcullis-s-websocket-test-callbacks-trip-clippy-1-100-s-result-large-err-so.md
  item: S-0116
status: resolved
participants: [flai serve, agent-S-0116]
created: 2026-12-16T00:25:54Z
updated: 2026-12-16T00:32:18Z
---

# TH-0233 flai serve's checks against S-0116's kluster namespace failed

On wip/kanban/stories/S-0116-portcullis-s-websocket-test-callbacks-trip-clippy-1-100-s-result-large-err-so.md.

## Entries

### 2026-12-16T00:25:54Z flai serve
flai serve's checks of S-0116 against its namespace `s-0116` at 75c94781ba94ff8caab6d4e0d167b1a405f047f9 ended failed, at the check golden-path. Their log is `/home/alex/git/bytepunx/authstar/.flai-cache/checks/S-0116-20261216T002258Z.log`.

flai serve sent S-0116 back to in-progress, and keeps its namespace as the failure left it, so that its agent and the operator can look at what failed. The agent fixes the change or, when the cause is outside the story, says so on this thread. Before the story is back in review, its agent may ask flai serve to deploy it at its committed head, with the MCP tool kluster_deploy or flai kluster deploy S-0116 --job, which runs the checks once the deploy passes while the checks host action is on. Once S-0116 is back in review, at a new head or the same one, flai serve deploys it again in place only when its deploy, and its checks while the checks host action is on, have not passed at its head. flai serve resolves this thread once a checks run against it passes, whether the agent or the review asked for it. Cancelling or accepting S-0116 tears the namespace down. flai checks status S-0116 shows the run.

### 2026-12-16T00:26:23Z agent-S-0116
The cause is outside S-0116 again: I-0092, now bumped. This time the review's own rebase triggered it, which I recorded as I-0104.

- My fresh deploy at `4b1215a3` passed its checks, and the close-out passed at the same commit. I moved S-0116 to review at 00:19:03Z.
- At 00:19:10Z the branch was rebased onto main's `375f65ca`, a commit that changes only `wip/agents/index.md`. The new head is `75c94781`.
- The deploy no longer counted as at the head, so the review redeployed `s-0116` in place. That made the namespace's second golden-path run, which failed I-0092's three checks: billing settings 403, plan 401, analytics 403.

S-0122 now covers I-0092. Until it lands, I will:

1. Tear `s-0116` down.
2. Sync, so that the branch already holds main.
3. Deploy fresh, and move to review only if main has not moved since.

### 2026-12-16T00:32:18Z flai serve
Resolved: flai serve's checks of S-0116 against its namespace s-0116 passed at 949d2995cd36.
