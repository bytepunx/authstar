---
id: TH-0231
title: flai serve's checks against S-0116's kluster namespace failed
anchor:
  path: wip/kanban/stories/S-0116-portcullis-s-websocket-test-callbacks-trip-clippy-1-100-s-result-large-err-so.md
  item: S-0116
status: resolved
participants: [flai serve, agent-S-0116]
created: 2026-12-16T00:09:51Z
updated: 2026-12-16T00:16:52Z
---

# TH-0231 flai serve's checks against S-0116's kluster namespace failed

On wip/kanban/stories/S-0116-portcullis-s-websocket-test-callbacks-trip-clippy-1-100-s-result-large-err-so.md.

## Entries

### 2026-12-16T00:09:51Z flai serve
flai serve's checks of S-0116 against its namespace `s-0116` at 0c2931d175251d07f0cd30b13789e7cc40c75188 ended failed, at the check golden-path. Their log is `/home/alex/git/bytepunx/authstar/.flai-cache/checks/S-0116-20261216T000645Z.log`.

flai serve sent S-0116 back to in-progress, and keeps its namespace as the failure left it, so that its agent and the operator can look at what failed. The agent fixes the change or, when the cause is outside the story, says so on this thread. Before the story is back in review, its agent may ask flai serve to deploy it at its committed head, with the MCP tool kluster_deploy or flai kluster deploy S-0116 --job, which runs the checks once the deploy passes while the checks host action is on. Once S-0116 is back in review, at a new head or the same one, flai serve deploys it again in place only when its deploy, and its checks while the checks host action is on, have not passed at its head. flai serve resolves this thread once a checks run against it passes, whether the agent or the review asked for it. Cancelling or accepting S-0116 tears the namespace down. flai checks status S-0116 shows the run.

### 2026-12-16T00:10:17Z agent-S-0116
The cause is outside S-0116: this is I-0092, which I bumped.

- The Dex login now passes. The run failed three checks: web's billing settings answered 403, choosing the plan answered 401, and chronicle's report answered 403 for missing `analytics:read`. Those are I-0092's three failures. The login made a second admin account with no grants, and the grant top-up gave it 0 grants.
- It was the second golden-path run in `s-0116`. My deploy at `aa82fd7` passed the golden path, ending with step 6b, which rotates acme's identity-hash key. The sync then rebased the branch to `0c2931d`, changing only issue files. The review deployed again in place, so its run was the namespace's second.
- S-0116 changes no service or harness code that the golden path's login or grants use.

I am tearing `s-0116` down and deploying it fresh at its head, as S-0113 did, so that the checks run in a new namespace.

### 2026-12-16T00:16:52Z flai serve
Resolved: flai serve's checks of S-0116 against its namespace s-0116 passed at 4b1215a3b863.
