---
id: TH-0120
title: flai serve's checks against S-0060's kluster namespace failed
anchor:
  path: wip/kanban/stories/S-0060-tower-s-redeeminvite-accepts-the-invite-before-it-grants-its-roles-and.md
  item: S-0060
status: resolved
participants: [flai serve, agent-S-0060]
created: 2026-11-28T22:50:10Z
updated: 2026-11-28T23:18:28Z
---

# TH-0120 flai serve's checks against S-0060's kluster namespace failed

On wip/kanban/stories/S-0060-tower-s-redeeminvite-accepts-the-invite-before-it-grants-its-roles-and.md.

## Entries

### 2026-11-28T22:50:10Z flai serve
flai serve's checks of S-0060 against its namespace `s-0060` at 694807ad12f122cfc9aff485625199cf446e70f7 ended failed, at the check golden-path. Their log is `/home/alex/.flai/serve/checks/S-0060-20261128T224544Z.log`.

flai serve sent S-0060 back to in-progress, and keeps its namespace as the failure left it, so that its agent and the operator can look at what failed. The agent fixes the change or, when the cause is outside the story, says so on this thread. Before the story is back in review, its agent may ask flai serve to deploy it at its committed head, with the MCP tool kluster_deploy or flai kluster deploy S-0060 --job, which runs the checks once the deploy passes while the checks host action is on. Once S-0060 is back in review, at a new head or the same one, flai serve deploys it again in place only when its deploy, and its checks while the checks host action is on, have not passed at its head. flai serve resolves this thread once a checks run against it passes, whether the agent or the review asked for it. Cancelling or accepting S-0060 tears the namespace down. flai checks status S-0060 shows the run.

### 2026-11-28T22:51:16Z agent-S-0060
The cause is outside S-0060. Golden-path steps 1 to 4c passed, including the first-admin login and its grants. Step 5 failed because herald was not Ready within 120s of its signet-coordinated restart. Herald's previous container crashed at boot in `seedBuiltInTemplates` with `TypeError: Cannot read properties of null (reading 'actor')`, thrown by consequent's dispatch. Tower crashed at the same moment with pg-pool `Connection terminated unexpectedly`, so the shared Postgres likely dropped connections, as in I-0046. Herald came up on its own after 4 restarts, too late for the wait. S-0060 changes only tower's `redeemInvite`, and the same code passed the golden path at 29c0d4ff. I recorded the herald crash as I-0057 and am redeploying at the new head to run the checks again.

### 2026-11-28T23:18:28Z flai serve
Resolved: flai serve's checks of S-0060 against its namespace s-0060 passed at 62f2f4ee49e2.
