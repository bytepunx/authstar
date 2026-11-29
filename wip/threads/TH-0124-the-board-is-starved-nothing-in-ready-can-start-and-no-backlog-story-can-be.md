---
id: TH-0124
title: "The board is starved: nothing in ready can start and no backlog story can be promoted"
anchor:
  path: wip/kanban/board.md
status: resolved
participants: [flai serve]
created: 2026-11-29T08:00:58Z
updated: 2026-11-29T12:26:53Z
---

# TH-0124 The board is starved: nothing in ready can start and no backlog story can be promoted

On wip/kanban/board.md.

## Entries

### 2026-11-29T08:00:58Z flai serve
No story in ready can start, no backlog story can be promoted, and 1 in-progress lane stands idle. flai serve adds an entry here when the list below changes, at most once every 15 minutes, and resolves this thread once a story has been able to start, or be promoted, for 15 minutes.

This host has no reminder channel, so without one nothing reminds you of this thread off the dashboard. Set one in a shell on the host with `flai serve notify set --url <webhook>` or `flai serve notify set --command <command>`.

Each backlog story, in the pull order, and the decision it waits on:

- S-0035 flai verify panics with a nil pointer dereference at cmd/verify.go:314 when its close-out job is interrupted: a draft; finalize it. It waits on TH-0123 Plan for S-0035: three tasks in three layers; the fix is upstream in flai, and S-0044 is a duplicate to fold in.
- S-0040 Signet never ends a restart-lock stream the client half-closes, so the Node client's lock.release() never resolves: a draft; finalize it.
- S-0041 Additive bumps to a shared issue file raise overlap messages between every story that bumped it, each waking the other story's agent: a draft; finalize it.
- S-0042 Kubernetes backs off a second clean restart-lock exit within minutes, so tower stays down about 10s longer: a draft; finalize it. It waits on TH-0099 Plan for S-0042: a restart supervisor in tower, herald, and keep restarts the server without ending the container, so the kubelet never backs off.
- S-0044 flai verify panics with a nil pointer dereference when its close-out job is terminated mid-tier: a draft; finalize it.
- S-0045 flai serve sends a story back from review when its own restart cancels the story's kluster checks: a draft; finalize it.
- S-0047 A flai serve self-upgrade restarts it mid-checks, and the cancelled run sends a passing story back from review as failed: a draft; finalize it.
- S-0049 Tower crashes on an unhandled pg 'error' event when the shared Postgres drops its connection, so a golden-path login gets 500: a draft; finalize it. It waits on TH-0089 S-0049: where does the fix to consequent-postgres's own pg pool land?
- S-0050 Overlap messages fire for design/issues/summary.md, a generated file flai regenerates at every rebase: a draft; finalize it.
- S-0051 Recording an issue grows a story's claim to the generated design/issues/summary.md, so every open story's agent is woken to agree who changes it first: a draft; finalize it.
- S-0054 A Rust client crate verifies portcullis's internal JWT, so a Rust upstream need not hand-roll it: a draft; finalize it. It waits on TH-0108 S-0054: cost of delay inputs, and the Rust crate's name, publishing, framework, and MSRV and TH-0109 Plan for S-0054: six tasks in five layers, from the crate's verifier to the developer guide.
- S-0064 Tower's testcontainers integration specs run in no test tier, so flai test and the close-out never run them: a draft; finalize it. It waits on TH-0118 Plan for S-0064: an integration tier per testcontainers service, and a check that keeps them in the tiers.

### 2026-11-29T08:16:22Z flai serve
The list changed. No story in ready can start, no backlog story can be promoted, and 2 in-progress lanes stand idle.

This host has no reminder channel, so without one nothing reminds you of this thread off the dashboard. Set one in a shell on the host with `flai serve notify set --url <webhook>` or `flai serve notify set --command <command>`.

Each backlog story, in the pull order, and the decision it waits on:

- S-0042 Kubernetes backs off a second clean restart-lock exit within minutes, so tower stays down about 10s longer: a draft; finalize it. It waits on TH-0099 Plan for S-0042: a restart supervisor in tower, herald, and keep restarts the server without ending the container, so the kubelet never backs off.
- S-0049 Tower crashes on an unhandled pg 'error' event when the shared Postgres drops its connection, so a golden-path login gets 500: a draft; finalize it. It waits on TH-0089 S-0049: where does the fix to consequent-postgres's own pg pool land?
- S-0054 A Rust client crate verifies portcullis's internal JWT, so a Rust upstream need not hand-roll it: a draft; finalize it. It waits on TH-0108 S-0054: cost of delay inputs, and the Rust crate's name, publishing, framework, and MSRV and TH-0109 Plan for S-0054: six tasks in five layers, from the crate's verifier to the developer guide.
- S-0064 Tower's testcontainers integration specs run in no test tier, so flai test and the close-out never run them: a draft; finalize it. It waits on TH-0118 Plan for S-0064: an integration tier per testcontainers service, and a check that keeps them in the tiers.

### 2026-11-29T12:11:20Z flai serve
The list changed. No story in ready can start, no backlog story can be promoted, and 1 in-progress lane stands idle.

This host has no reminder channel, so without one nothing reminds you of this thread off the dashboard. Set one in a shell on the host with `flai serve notify set --url <webhook>` or `flai serve notify set --command <command>`.

Each backlog story, in the pull order, and the decision it waits on:

- S-0049 Tower crashes on an unhandled pg 'error' event when the shared Postgres drops its connection, so a golden-path login gets 500: a draft; finalize it. It waits on TH-0089 S-0049: where does the fix to consequent-postgres's own pg pool land?
- S-0054 A Rust client crate verifies portcullis's internal JWT, so a Rust upstream need not hand-roll it: a draft; finalize it. It waits on TH-0108 S-0054: cost of delay inputs, and the Rust crate's name, publishing, framework, and MSRV and TH-0109 Plan for S-0054: six tasks in five layers, from the crate's verifier to the developer guide.
- S-0064 Tower's testcontainers integration specs run in no test tier, so flai test and the close-out never run them: a draft; finalize it. It waits on TH-0118 Plan for S-0064: an integration tier per testcontainers service, and a check that keeps them in the tiers.

### 2026-11-29T12:26:53Z flai serve
Resolved: Every in-progress lane is taken, so the board is no longer starved.
