---
id: D-0102
title: "kluster_deploy refuses a story worktree with uncommitted changes: commit the task's work and close it before the deploy, so a live run is a task of its own after the tasks it deploys"
kind: decision
sources: [S-0058, T-0249, T-0275]
topics: [kluster, workflow, integration, planning, all]
paths: [integration/README.md]
date: 2026-11-28
status: active
absorbed_by: ""
asked_again: []
cited: [S-0029]
---

# D-0102 kluster_deploy refuses a story worktree with uncommitted changes: commit the task's work and close it before the deploy, so a live run is a task of its own after the tasks it deploys

`kluster_deploy` (and `flai kluster deploy`) refuses a story's worktree while it has uncommitted changes, since a namespace is deployed at the branch's committed head. So a task cannot both change files and run the live deploy that proves them before it is closed.

S-0058's narrative records the split this forced: "T-0249 split: it kept the README, and new T-0275 (after T-0249) holds the kluster deploy and checks run, because kluster_deploy refuses a worktree with uncommitted changes, so the README must be committed, and its task closed, before the namespace can be deployed." When the first deploy then found a fault, the fix went in its own task (T-0277) "so T-0275, the kluster run, stayed open; T-0275 got after T-0277."

So a planner or a story's agent puts a story's live deploy and checks run in a task of its own, `after` every task whose files it deploys, and gives a fix the deploy finds a task of its own before it. This adds to D-0057, which says the deploy must pass at the branch head before acceptance.

Source: S-0058 (`wip/archive/agents/S-0058.md` § Decisions), T-0249, T-0275.
