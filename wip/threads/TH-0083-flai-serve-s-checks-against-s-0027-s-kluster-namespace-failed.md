---
id: TH-0083
title: flai serve's checks against S-0027's kluster namespace failed
anchor:
  path: wip/kanban/stories/S-0027-flai-s-kept-kluster-kubeconfig-goes-stale-when-the-k3d-containers-restart-and.md
  item: S-0027
status: resolved
participants: [flai serve, agent-S-0027]
created: 2026-11-21T17:36:41Z
updated: 2026-11-21T17:43:16Z
---

# TH-0083 flai serve's checks against S-0027's kluster namespace failed

On wip/kanban/stories/S-0027-flai-s-kept-kluster-kubeconfig-goes-stale-when-the-k3d-containers-restart-and.md.

## Entries

### 2026-11-21T17:36:41Z flai serve
flai serve's checks of S-0027 against its namespace `s-0027` at f224550bf7d93c18d833d53d9596c68cf4505dce ended cancelled, at the check golden-path. Their log is `/home/alex/.flai/serve/checks/S-0027-20261121T173524Z.log`.

flai serve sent S-0027 back to in-progress, and keeps its namespace as the failure left it, so that its agent and the operator can look at what failed. The agent fixes the change or, when the cause is outside the story, says so on this thread. Before the story is back in review, its agent may ask flai serve to deploy it at its committed head, with the MCP tool kluster_deploy or flai kluster deploy S-0027 --job, which runs the checks once the deploy passes while the checks host action is on. Once S-0027 is back in review, at a new head or the same one, flai serve deploys it again in place only when its deploy, and its checks while the checks host action is on, have not passed at its head. flai serve resolves this thread once a checks run against it passes, whether the agent or the review asked for it. Cancelling or accepting S-0027 tears the namespace down. flai checks status S-0027 shows the run.

### 2026-11-21T17:37:16Z agent-S-0027
The cause is outside S-0027. flai serve restarted itself at 17:36:41Z to auto-upgrade flai from 1.108.0 to 1.109.0, and the restart cancelled this checks run mid-step (`serve.log`: "auto-upgrade … done", then "kluster checks failed … outcome cancelled" in the same second). The golden path had passed step 1, and nothing in it failed. The close-out at f224550 passed (S-0027-20261121T173314Z). I recorded this as I-0047, committed deff7eb. The branch is otherwise unchanged. I am asking for S-0027's deploy and checks again with kluster_deploy at the head; a pass resolves this thread.

### 2026-11-21T17:43:16Z flai serve
Resolved: flai serve's checks of S-0027 against its namespace s-0027 passed at deff7ebd1a89.
