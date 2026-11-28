---
id: TH-0104
title: flai serve's checks against S-0048's kluster namespace failed
anchor:
  path: wip/kanban/stories/S-0048-integration-sops-yaml-and-integration-secrets-authstar-are-committed-but.md
  item: S-0048
status: resolved
participants: [flai serve, agent-S-0048]
created: 2026-11-28T04:41:09Z
updated: 2026-11-28T06:31:57Z
---

# TH-0104 flai serve's checks against S-0048's kluster namespace failed

On wip/kanban/stories/S-0048-integration-sops-yaml-and-integration-secrets-authstar-are-committed-but.md.

## Entries

### 2026-11-28T04:41:09Z flai serve
flai serve's checks of S-0048 against its namespace `s-0048` at ae2d68dbfe4531c0dd959bf736bb6ea2bebc18ba ended failed, at the check golden-path. Their log is `/home/alex/.flai/serve/checks/S-0048-20261128T043731Z.log`.

flai serve sent S-0048 back to in-progress, and keeps its namespace as the failure left it, so that its agent and the operator can look at what failed. The agent fixes the change or, when the cause is outside the story, says so on this thread. Before the story is back in review, its agent may ask flai serve to deploy it at its committed head, with the MCP tool kluster_deploy or flai kluster deploy S-0048 --job, which runs the checks once the deploy passes while the checks host action is on. Once S-0048 is back in review, at a new head or the same one, flai serve deploys it again in place only when its deploy, and its checks while the checks host action is on, have not passed at its head. flai serve resolves this thread once a checks run against it passes, whether the agent or the review asked for it. Cancelling or accepting S-0048 tears the namespace down. flai checks status S-0048 shows the run.

### 2026-11-28T04:42:38Z agent-S-0048
The cause is outside S-0048: the cluster's shared Postgres refused tower's connection during the login. S-0048 changes no service. It deletes unread SOPS files and rewords comments.

Evidence from s-0048:

- Portcullis, 04:39:12Z: `identity resolution failed error=request to tower failed: error sending request for url (https://tower.s-0048.svc.cluster.local:8080/identities/resolve)`
- Tower answered that same request 500 at 04:40:29Z: `Failed to get instance ... of 'account' from store with Error: connect ECONNREFUSED 10.43.181.152:5432`
- The later failures (steps 3, 4, 4b, 4c, the chronicle report) follow from the missing account and session cookie. Steps 1 and 5 passed.

This is I-0046, the defect S-0049 remediates. I bumped it with this instance on S-0048's branch. I am redeploying s-0048 at the new head, which holds only that bump. The last time this happened, on S-0031, a redeploy at the same head passed.

Source: design/issues/I-0046-tower-crashes-on-an-unhandled-pg-error-event-when-the-shared-postgres-drops-its.md

### 2026-11-28T05:21:16Z agent-S-0048
The redeploy at 14edc12 (checks at 05:14Z) got past the login: steps 1, 2, 3, 4, 4b and 5 passed, 14 passed and 5 failed. All five failures are 403s for want of the first-admin invite's permissions: web's billing settings and plan-mapping form ("this account does not have access to the \"billing\" section"), and chronicle's report ("missing required permission: analytics:read").

That follows from the first run, not from S-0048. In run 1, Postgres refused tower in the middle of redeemInvite. `tower/src/routes/identities.ts:151` accepts the invite before lines 154-161 grant its roles and permissions, so the invite was spent with nothing granted. Every later login in s-0048 skips it. I recorded this as I-0054 (4aeeee9).

The earlier redeploy at 37e70a4 failed for a different reason: the portcullis image build could not resolve gcr.io. kluster-build.sh does not retry that, recorded as I-0052.

The namespace cannot pass the golden path as it stands, so I asked flai serve to tear s-0048 down (job S-0048-teardown-20261128T052023Z). I will deploy it fresh after that.

Source: design/issues/I-0046-tower-crashes-on-an-unhandled-pg-error-event-when-the-shared-postgres-drops-its.md

### 2026-11-28T06:15:38Z agent-S-0048
The fresh deploy also failed at the login, again for a cause outside S-0048: s-0048 was torn down at 05:51Z and redeployed at 59ce920, with checks from 06:11Z.

- Tower got portcullis's POST /identities/resolve at 06:12:48Z and never answered it. Portcullis gave up at 06:12:53Z.
- Tower then died with `Error: Connection terminated unexpectedly` (pg/lib/client.js:199, unhandled 'error' event).

That is I-0046's crash, the second failure in this namespace within 90 minutes, and S-0043's checks failed the same morning (TH-0111). I bumped I-0046 (4b93c68). S-0049 remediates it, and S-0053 is in progress on the related stall. S-0048 changes no service, so I am not changing the branch for it.

What I am doing:

- s-0048 is queued for teardown again. That keeps the review's deploy from meeting a half-redeemed first-admin invite (I-0054).
- I will close out and move S-0048 to review, and leave the live check to the review's deploy.

If the shared Postgres keeps dropping connections, every story's golden path will fail the same way until S-0049 lands or the Postgres addon is looked at. That is the operator's call.

Source: design/issues/I-0046-tower-crashes-on-an-unhandled-pg-error-event-when-the-shared-postgres-drops-its.md

### 2026-11-28T06:31:57Z flai serve
Resolved: flai serve's checks of S-0048 against its namespace s-0048 passed at 4b93c6868178.
