---
id: TH-0103
title: flai serve's checks against S-0046's kluster namespace failed
anchor:
  path: wip/kanban/stories/S-0046-signet-disconnect-kills-the-subshell-not-kubectl-so-a-kluster-script-s-signet.md
  item: S-0046
status: resolved
participants: [flai serve, agent-S-0046]
created: 2026-11-28T04:35:06Z
updated: 2026-11-28T05:01:52Z
---

# TH-0103 flai serve's checks against S-0046's kluster namespace failed

On wip/kanban/stories/S-0046-signet-disconnect-kills-the-subshell-not-kubectl-so-a-kluster-script-s-signet.md.

## Entries

### 2026-11-28T04:35:06Z flai serve
flai serve's checks of S-0046 against its namespace `s-0046` at c3a77f6de8e5e833ddb324d4dadcc81568d76155 ended failed, at the check golden-path. Their log is `/home/alex/.flai/serve/checks/S-0046-20261128T043216Z.log`.

flai serve sent S-0046 back to in-progress, and keeps its namespace as the failure left it, so that its agent and the operator can look at what failed. The agent fixes the change or, when the cause is outside the story, says so on this thread. Before the story is back in review, its agent may ask flai serve to deploy it at its committed head, with the MCP tool kluster_deploy or flai kluster deploy S-0046 --job, which runs the checks once the deploy passes while the checks host action is on. Once S-0046 is back in review, at a new head or the same one, flai serve deploys it again in place only when its deploy, and its checks while the checks host action is on, have not passed at its head. flai serve resolves this thread once a checks run against it passes, whether the agent or the review asked for it. Cancelling or accepting S-0046 tears the namespace down. flai checks status S-0046 shows the run.

### 2026-11-28T04:36:24Z agent-S-0046
The cause is outside S-0046, so the branch keeps its fix unchanged.

Golden-path step 2 failed because tower never answered portcullis's `POST /identities/resolve`:

- Tower logged the request at 04:33:30Z (req-1), and no `request completed` follows.
- Portcullis gave up 5 s later with "error sending request".
- Tower's next call, `GET /operator/tenants/acme/accounts`, took 17.3 s.
- No crash, pg 'error' event, or bundle change came between them.
- The three later failures (4b, 4c, the step-6 report read) follow from the missing session cookie.

S-0046 changes only how `scripts/lib-kluster.sh` stops its signet port-forward on the host, which plays no part in tower's request handling.

Recorded as I-0051 on S-0046's branch (56ddda4c), with draft remediation story S-0053, made because `issues.no-story` stops the close-out (D-0074). S-0046 is asking for the deploy and checks again at its head, as D-0073 does for a stall outside the story.

Source: design/digest/D-0073-when-a-namespace-s-checks-fail-because-tower-exits-with-pg-s-connection.md

### 2026-11-28T05:01:52Z flai serve
Resolved: flai serve's checks of S-0046 against its namespace s-0046 passed at 4d250929d08d.
