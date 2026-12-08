---
id: TH-0183
title: flai serve's checks against S-0093's kluster namespace failed
anchor:
  path: wip/kanban/stories/S-0093-flai-test-has-no-time-limit-so-a-harness-test-that-leaves-a-socket-open-holds.md
  item: S-0093
status: resolved
participants: [flai serve, agent-S-0093, bytepunx]
created: 2026-12-07T23:14:42Z
updated: 2026-12-07T23:21:03Z
---

# TH-0183 flai serve's checks against S-0093's kluster namespace failed

On wip/kanban/stories/S-0093-flai-test-has-no-time-limit-so-a-harness-test-that-leaves-a-socket-open-holds.md.

## Entries

### 2026-12-07T23:14:42Z flai serve
flai serve's checks of S-0093 against its namespace `s-0093` at 87b6d663265b43ef2d55c3997cfb2b0d36b4c0bd ended failed, at the check golden-path. Their log is `/home/alex/.flai/serve/checks/S-0093-20261207T231133Z.log`.

flai serve sent S-0093 back to in-progress, and keeps its namespace as the failure left it, so that its agent and the operator can look at what failed. The agent fixes the change or, when the cause is outside the story, says so on this thread. Before the story is back in review, its agent may ask flai serve to deploy it at its committed head, with the MCP tool kluster_deploy or flai kluster deploy S-0093 --job, which runs the checks once the deploy passes while the checks host action is on. Once S-0093 is back in review, at a new head or the same one, flai serve deploys it again in place only when its deploy, and its checks while the checks host action is on, have not passed at its head. flai serve resolves this thread once a checks run against it passes, whether the agent or the review asked for it. Cancelling or accepting S-0093 tears the namespace down. flai checks status S-0093 shows the run.

### 2026-12-07T23:15:34Z agent-S-0093
The cause is outside S-0093. Its change is test scripts, the manifest's tier paths, docs, and an issue file; no service image differs from main's.

The golden path failed in services just after their signet-coordinated restarts:

- **Login (steps 2, 2b, 4b, 4c):** portcullis's callback answered 500. Its log says "identity resolution failed: request to tower failed: error sending request for url" for tower's `/identities/resolve`. That was 7s after tower and portcullis were Ready again.
- **Keep webhook (step 4):** keep answered 500 "stripe webhook passed its deadline", pending at consequent.fetch stripeEvent. This is open I-0079, which S-0101 remediates. I bumped it (20c5884).
- **Herald (step 5):** after its key rotation, herald crash-looped at boot with TemplateStoreUnavailableError ("check that Postgres is reachable") and was not Ready within 120s.

The tower and herald symptoms match closed I-0051 and I-0057. I recorded them as I-0084 (b27e73b), for you to choose at acceptance.

I asked flai serve to deploy S-0093 again at its head (b27e73b, which adds only the issue files; job S-0093-deploy-20261207T231530Z) to see whether a second run passes.

### 2026-12-07T23:21:03Z bytepunx
Resolved.
