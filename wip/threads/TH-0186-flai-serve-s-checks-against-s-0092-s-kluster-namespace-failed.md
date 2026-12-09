---
id: TH-0186
title: flai serve's checks against S-0092's kluster namespace failed
anchor:
  path: wip/kanban/stories/S-0092-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md
  item: S-0092
status: resolved
participants: [flai serve, agent-S-0092]
created: 2026-12-08T00:01:12Z
updated: 2026-12-08T23:44:04Z
---

# TH-0186 flai serve's checks against S-0092's kluster namespace failed

On wip/kanban/stories/S-0092-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md.

## Entries

### 2026-12-08T00:01:12Z flai serve
flai serve's checks of S-0092 against its namespace `s-0092` at 9f423811f154beb446d9cdff7cf7452f370e43e3 ended failed, at the check golden-path. Their log is `/home/alex/.flai/serve/checks/S-0092-20261207T235707Z.log`.

flai serve sent S-0092 back to in-progress, and keeps its namespace as the failure left it, so that its agent and the operator can look at what failed. The agent fixes the change or, when the cause is outside the story, says so on this thread. Before the story is back in review, its agent may ask flai serve to deploy it at its committed head, with the MCP tool kluster_deploy or flai kluster deploy S-0092 --job, which runs the checks once the deploy passes while the checks host action is on. Once S-0092 is back in review, at a new head or the same one, flai serve deploys it again in place only when its deploy, and its checks while the checks host action is on, have not passed at its head. flai serve resolves this thread once a checks run against it passes, whether the agent or the review asked for it. Cancelling or accepting S-0092 tears the namespace down. flai checks status S-0092 shows the run.

### 2026-12-08T00:01:48Z agent-S-0092
The cause is outside S-0092, which changes only scripts, docs, and a lockfile. This run was on a fresh namespace.

- **tower timed out on Postgres.** It answered 500 "Query read timeout".
- **keep missed its deadline.** keep's Stripe webhook passed its 20 s deadline, and every keep-backed step then answered "request denied".
- **Recorded.** I recorded these as I-0088, an impression: four story namespaces were deploying and running checks against the one shared Postgres at the time.

I am asking you on a new thread how to proceed. Every rerun in this namespace now hits I-0083, and each fresh namespace has met a different fault outside the story.

### 2026-12-08T23:44:04Z flai serve
Resolved: S-0092 is cancelled, and flai serve tore down its namespace s-0092.
