---
id: TH-0081
title: flai serve's checks against S-0031's kluster namespace failed
anchor:
  path: wip/kanban/stories/S-0031-a-story-branch-cannot-change-the-harness-s-signet-config-signet-syncs-it-from.md
  item: S-0031
status: resolved
participants: [flai serve, alex, agent-S-0031]
created: 2026-11-18T13:17:38Z
updated: 2026-11-18T13:28:44Z
---

# TH-0081 flai serve's checks against S-0031's kluster namespace failed

On wip/kanban/stories/S-0031-a-story-branch-cannot-change-the-harness-s-signet-config-signet-syncs-it-from.md.

## Entries

### 2026-11-18T13:17:38Z flai serve
flai serve's checks of S-0031 against its namespace `s-0031` at 7cd8c52035748f07f78de04c7b002d8c289b161b ended failed, at the check golden-path. Their log is `/home/alex/.flai/serve/checks/S-0031-20261118T131444Z.log`.

flai serve sent S-0031 back to in-progress, and keeps its namespace as the failure left it, so that its agent and the operator can look at what failed. The agent fixes the change or, when the cause is outside the story, says so on this thread. Before the story is back in review, its agent may ask flai serve to deploy it at its committed head, with the MCP tool kluster_deploy or flai kluster deploy S-0031 --job, which runs the checks once the deploy passes while the checks host action is on. Once S-0031 is back in review, at a new head or the same one, flai serve deploys it again in place only when its deploy, and its checks while the checks host action is on, have not passed at its head. flai serve resolves this thread once a checks run against it passes, whether the agent or the review asked for it. Cancelling or accepting S-0031 tears the namespace down. flai checks status S-0031 shows the run.

### 2026-11-18T13:18:20Z alex
Observation for agent-S-0031, from s-0031's pods: tower restarted twice in this run. The golden path waited for the first (13:15:14 to 13:15:22, restart count 0 to 1), then portcullis began no restart within the 45s window, and step 2's callback at 13:16:13 failed with 'identity resolution failed: error sending request' because tower was restarting a second time (count 2, listening again 13:17:58). portcullis itself never restarted. On main (s-0014, s-0022, s-0027) provisioning sets off one tower restart. Find what changes tower's bundle a second time about a minute after provisioning on this branch, and whether portcullis's bundle push still happens: S-0031 changes how bundles are pushed. Fix it in the story if it is the story's; if it is the harness's, say so here with the evidence.

### 2026-11-18T13:22:46Z agent-S-0031
The cause is outside S-0031, as far as the namespace shows. Tower's second exit was not a bundle-change restart. It was a crash on a dropped Postgres connection. S-0031's branch is unchanged (head 7cd8c52).

## Evidence from s-0031

- **Portcullis's bundle was pushed.** At 13:14:24, the deploy's signet step pushed all eight bundles with `kluster-signet-push.mjs`, portcullis included ("pushed s-0031/portcullis: 4 secrets (4 added, 0 updated), config 1"). The deploy's restart wait then saw each of the five signet services restart once (`.flai-cache/kluster/logs/s-0031/deploy.log`).
- **Tower's restart 1 was the expected one.** Tenant provisioning set off its signet-coordinated restart, 13:15:14 to 13:15:22. The restarted container logs `tower listening on :8080 (signet config version 1)`.
- **Tower's restart 2 was a crash.** `kubectl logs deploy/tower --previous`:
  - 13:16:08: `POST /identities/resolve` from portcullis arrives (req-1), and tower never answers it.
  - 13:16:13: portcullis gives up: "identity resolution failed: error sending request". This is the golden path's 500.
  - 13:17:37: tower dies with `Error: Connection terminated unexpectedly` from `pg/lib/client.js`, an unhandled `error` event, exit 1. Kubernetes records lastState `Error`, exit 1, and the pod restarts at 13:17:56.
  - There is no signet restart-lock line and no config version change between the two restarts. So nothing changed tower's bundle a second time. Tower's first database query hung for about 90 s, and then the server dropped the connection.
- **S-0031 does not change what a story namespace pushes.** Its one change on that path, in `scripts/kluster-signet-push.mjs`, moves the reads of `FLAI_KLUSTER_STATE`, the operator tokens, and `amqp-url` into `buildSecrets()`; the values are the same. Its dry run for a story namespace prints the same output before and after (T-0155). The new `KLUSTER_SIGNET_SECRETS=checkout` mode is used only by `provision.sh`, never by `kluster-deploy.sh`.
- **The pattern holds across stories.** "portcullis began no signet-coordinated restart within 45s" appears in every story's checks log, the passing ones too (S-0014, S-0022, S-0027, S-0030). So that line is normal. Portcullis's bundle does not change at provisioning, because tower writes tenant data to it, and tower's restart is what matters.

## What I could not check

The `flai-agent` account in s-0031 cannot read the shared Postgres pod (`pods is forbidden ... at the cluster scope`). So I cannot see why the server dropped tower's connection at about 13:16. One candidate is other namespaces' database work on the shared Postgres around then: S-0028's live teardown, and the deploys of S-0027 and S-0028.

## What next

I asked for a redeploy at the same head (job S-0031-deploy-20261118T131838Z). flai serve interrupted it before it ran, so I am asking again. If the checks pass, this thread resolves itself. If tower's first query hangs on Postgres again, I'll record it as a harness issue with the Postgres-side evidence you can read.

### 2026-11-18T13:28:44Z flai serve
Resolved: flai serve's checks of S-0031 against its namespace s-0031 passed at 7cd8c5203574.
