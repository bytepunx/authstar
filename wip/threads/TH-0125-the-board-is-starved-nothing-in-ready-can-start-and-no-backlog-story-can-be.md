---
id: TH-0125
title: "The board is starved: nothing in ready can start and no backlog story can be promoted"
anchor:
  path: wip/kanban/board.md
status: resolved
participants: [flai serve]
created: 2026-11-29T13:20:08Z
updated: 2026-11-29T13:46:03Z
---

# TH-0125 The board is starved: nothing in ready can start and no backlog story can be promoted

On wip/kanban/board.md.

## Entries

### 2026-11-29T13:20:08Z flai serve
No story in ready can start, no backlog story can be promoted, and 1 in-progress lane stands idle. flai serve adds an entry here when the list below changes, at most once every 15 minutes, and resolves this thread once a story has been able to start, or be promoted, for 15 minutes.

This host has no reminder channel, so without one nothing reminds you of this thread off the dashboard. Set one in a shell on the host with `flai serve notify set --url <webhook>` or `flai serve notify set --command <command>`.

Each backlog story, in the pull order, and the decision it waits on:

- S-0054 A Rust client crate verifies portcullis's internal JWT, so a Rust upstream need not hand-roll it: a draft; finalize it. It waits on TH-0108 S-0054: cost of delay inputs, and the Rust crate's name, publishing, framework, and MSRV and TH-0109 Plan for S-0054: six tasks in five layers, from the crate's verifier to the developer guide.
- S-0064 Tower's testcontainers integration specs run in no test tier, so flai test and the close-out never run them: a draft; finalize it. It waits on TH-0118 Plan for S-0064: an integration tier per testcontainers service, and a check that keeps them in the tiers.

### 2026-11-29T13:46:03Z flai serve
Resolved: Every in-progress lane is taken, so the board is no longer starved.
