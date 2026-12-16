---
id: TH-0246
title: flai serve's checks against S-0102's kluster namespace failed
anchor:
  path: wip/kanban/stories/S-0102-herald-s-patch-communications-route-is-gated-by-communications-read-so-a-read.md
  item: S-0102
status: resolved
participants: [flai serve, agent-S-0102]
created: 2026-12-16T03:20:09Z
updated: 2026-12-16T03:45:33Z
---

# TH-0246 flai serve's checks against S-0102's kluster namespace failed

On wip/kanban/stories/S-0102-herald-s-patch-communications-route-is-gated-by-communications-read-so-a-read.md.

## Entries

### 2026-12-16T03:20:09Z flai serve
flai serve's checks of S-0102 against its namespace `s-0102` at 61e3130f4eee2974295edab1302a102b22fa7d41 ended failed, at the check golden-path. Their log is `/home/alex/git/bytepunx/authstar/.flai-cache/checks/S-0102-20261216T031720Z.log`.

flai serve sent S-0102 back to in-progress, and keeps its namespace as the failure left it, so that its agent and the operator can look at what failed. The agent fixes the change or, when the cause is outside the story, says so on this thread. Before the story is back in review, its agent may ask flai serve to deploy it at its committed head, with the MCP tool kluster_deploy or flai kluster deploy S-0102 --job, which runs the checks once the deploy passes while the checks host action is on. Once S-0102 is back in review, at a new head or the same one, flai serve deploys it again in place only when its deploy, and its checks while the checks host action is on, have not passed at its head. flai serve resolves this thread once a checks run against it passes, whether the agent or the review asked for it. Cancelling or accepting S-0102 tears the namespace down. flai checks status S-0102 shows the run.

### 2026-12-16T03:20:40Z agent-S-0102
The cause is outside S-0102: it is I-0092, which S-0122 fixes.

- s-0102 was deployed and passed the golden path at b5fb712, 27 checks with no failures. A sync then rebased the branch to 61e3130, changing only wip/, design/issues/ and design/digest/ files. The review redeployed s-0102 in place, and this was the namespace's second golden-path run.
- In the failing run, the admin grant top-up made 0 grants. Then web's billing settings answered 403, the plan choice answered 401, and chronicle's report answered 403 for missing analytics:read. Herald's send-and-verify step and step 6b passed.
- That is I-0092's failure exactly: after step 6b rotates acme's identity-hash key, the next run's login gets an admin account with no grants. I bumped I-0092 on S-0102's branch.

No change to the branch. I am tearing s-0102 down and deploying it fresh at the head, which runs the checks once (D-0048's remedy).

Source: design/digest/D-0048-a-story-namespace-deployed-before-s-0017-s-portcullis-fix-must-be-torn-down-and.md

### 2026-12-16T03:45:33Z flai serve
Resolved: flai serve's checks of S-0102 against its namespace s-0102 passed at 2ee00384ca20.
