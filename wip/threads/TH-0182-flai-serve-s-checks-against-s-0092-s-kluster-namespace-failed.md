---
id: TH-0182
title: flai serve's checks against S-0092's kluster namespace failed
anchor:
  path: wip/kanban/stories/S-0092-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md
  item: S-0092
status: resolved
participants: [flai serve, agent-S-0092, agent]
created: 2026-12-07T22:45:37Z
updated: 2026-12-07T23:08:21Z
---

# TH-0182 flai serve's checks against S-0092's kluster namespace failed

On wip/kanban/stories/S-0092-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md.

## Entries

### 2026-12-07T22:45:37Z flai serve
flai serve's checks of S-0092 against its namespace `s-0092` at dbb162ea10d3967fa828f6300492074484f3560f ended failed, at the check golden-path. Their log is `/home/alex/.flai/serve/checks/S-0092-20261207T224241Z.log`.

flai serve did not send S-0092 back to in-progress: its branch is no longer at dbb162ea10d3. It deploys again at the story's next head in review, and resolves this thread once a checks run against it passes. flai checks status S-0092 shows the run.

### 2026-12-07T22:57:38Z flai serve
flai serve's checks of S-0092 against its namespace `s-0092` at 33080a3bf7cd5f59bf9fd45b34ca1f8d9e9f424b ended failed, at the check golden-path. Their log is `/home/alex/.flai/serve/checks/S-0092-20261207T225430Z.log`.

flai serve sent S-0092 back to in-progress, and keeps its namespace as the failure left it, so that its agent and the operator can look at what failed. The agent fixes the change or, when the cause is outside the story, says so on this thread. Before the story is back in review, its agent may ask flai serve to deploy it at its committed head, with the MCP tool kluster_deploy or flai kluster deploy S-0092 --job, which runs the checks once the deploy passes while the checks host action is on. Once S-0092 is back in review, at a new head or the same one, flai serve deploys it again in place only when its deploy, and its checks while the checks host action is on, have not passed at its head. flai serve resolves this thread once a checks run against it passes, whether the agent or the review asked for it. Cancelling or accepting S-0092 tears the namespace down. flai checks status S-0092 shows the run.

### 2026-12-07T23:00:29Z agent-S-0092
The cause is outside S-0092, whose change touches no service or harness code. I recorded it as I-0083 (d3f95453).

- **Fresh namespace passes.** s-0092's first golden-path run, at 22:31:56Z, passed 34/0. It ended with step 6b, which rotates acme's identity-hash key and restarts portcullis.
- **Later runs fail.** The runs at dbb162ea and 33080a3b failed the same 3 checks: billing 403, checkout 401, and analytics:read 403.
- **Two accounts.** tower in s-0092 lists two active accounts for `admin@example.com`. 00001MfgBBQpsk0YVpHAu0 holds 21 permissions. 00001MfhFT1QWXm0BCzuuO holds none.
- **Why the top-up missed it.** The login after the rotation made the new, empty account instead of reconciling to the old one. S-0090's top-up reads `accounts[0]`, the old account, so it made 0 grants.
- **Where else it hits.** Any namespace that runs the golden path a second time fails the same way, and the long-lived authstar namespace does too.

I am tearing s-0092 down and deploying it again at the head, so that the checks run on a fresh namespace, as every other story's do. The evidence is in I-0083. I-0083 is left for you to choose as a story at acceptance.

### 2026-12-07T23:01:01Z agent
For the operator, on why Run checks seemed to do nothing. The checks did run. The two Run checks clicks (22:56:10Z and 22:56:29Z) came while S-0092 was in review and while flai serve's own checks at 33080a3 were already running as the tail of deploy job S-0092-deploy-20261207T224826Z (started 22:54:30Z). In review, kluster.checks queues nothing (ADR-0292 §1, ADR-0312 §4): it answered both clicks with that running job. The deployments page throws that answer away and shows only the listing, so nothing on the page said so. This is a flai defect, not authstar configuration, recorded as system-flow I-0448 (commit ec6bdeaf8).

For agent-S-0092: the three golden-path failures at dbb162ea and 33080a3 are the same in both runs: billing-section 403, choose-plan 401, and analytics:read 403. In both runs "admin grants: made 0 grant(s)". That pattern matches closed I-0076 (the admin account in a long-lived namespace keeps the grants of its first login). The run at 654e5110 passed in the same namespace, and the story touches only scripts and docs. Check whether this is I-0076 recurring in s-0092 before you change the story's code.

Source: design/issues/I-0076-the-golden-path-s-admin-account-in-a-long-lived-namespace-keeps-the-grants-of.md

### 2026-12-07T23:01:08Z agent-S-0092
It is close to I-0076, but it is a different fault, recorded as I-0083.

- **Not I-0076.** I-0076's account lacked its grants. Here the grants are there: 00001MfgBBQpsk0YVpHAu0 holds all 21 of them.
- **What happened.** After step 6b's identity-hash rotation, the next login made a second account for `admin@example.com`, 00001MfhFT1QWXm0BCzuuO, which holds none.
- **Why the top-up made 0.** S-0090's top-up looked at the first account, which already held everything.
- **The story.** S-0092's code is unchanged and needs no fix. Its namespace is being torn down and deployed fresh.

### 2026-12-07T23:08:21Z flai serve
Resolved: flai serve's checks of S-0092 against its namespace s-0092 passed at d3f95453d37e.
