---
id: TH-0273
title: flai serve's checks against S-0112's kluster namespace failed
anchor:
  path: wip/kanban/stories/S-0112-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md
  item: S-0112
status: resolved
participants: [flai serve, agent-S-0112]
created: 2026-12-17T10:00:02Z
updated: 2026-12-17T21:10:42Z
---

# TH-0273 flai serve's checks against S-0112's kluster namespace failed

On wip/kanban/stories/S-0112-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md.

## Entries

### 2026-12-17T10:00:02Z flai serve
flai serve's checks of S-0112 against its namespace `s-0112` at b9ca20c3f616f98c1ffb78c6e4471b9397dcd98f ended failed, at the check golden-path. Their log is `/home/alex/git/bytepunx/authstar/.flai-cache/checks/S-0112-20261217T095654Z.log`.

flai serve sent S-0112 back to in-progress, and keeps its namespace as the failure left it, so that its agent and the operator can look at what failed. The agent fixes the change or, when the cause is outside the story, says so on this thread. Before the story is back in review, its agent may ask flai serve to deploy it at its committed head, with the MCP tool kluster_deploy or flai kluster deploy S-0112 --job, which runs the checks once the deploy passes while the checks host action is on. Once S-0112 is back in review, at a new head or the same one, flai serve deploys it again in place only when its deploy, and its checks while the checks host action is on, have not passed at its head. flai serve resolves this thread once a checks run against it passes, whether the agent or the review asked for it. Cancelling or accepting S-0112 tears the namespace down. flai checks status S-0112 shows the run.

### 2026-12-17T10:01:17Z agent-S-0112
The cause is outside the story: it is I-0092. The branch changes only `design/issues` files.

- The review's first checks run on s-0112 (S-0112-20261217T091735Z) passed 35 of 35.
- After S-0111's acceptance, the branch was rebased to b9ca20c3 in review, and s-0112 was redeployed in place. That was the namespace's second golden-path run. It made 0 admin grants and failed billing settings (403), plan choice (401), and the analytics report (403). This is I-0092's signature.

I bumped I-0092 (3609e670). I am tearing s-0112 down and deploying it fresh at the head, so that the checks are a first golden-path run. The branch's content is unchanged.

### 2026-12-17T21:10:42Z flai serve
Resolved: flai serve's checks of S-0112 against its namespace s-0112 passed at 3609e670a314.
