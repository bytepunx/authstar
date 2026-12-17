---
id: D-0102
title: "kluster_deploy refuses a story worktree with uncommitted changes: commit the task's work and close it before the deploy, so a live run is a task of its own after the tasks it deploys"
kind: decision
sources: [S-0058, T-0249, T-0275, S-0029, T-0169, S-0071, T-0310, T-0312, S-0076, T-0351, S-0083, T-0391, T-0430, S-0118, T-0493, T-0494]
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

S-0029 met it in its live task T-0169, whose scenario change had to be on the branch before the deploy that proves it. Its narrative's Decisions: "T-0169's scenario change was committed by hand (d184232c) before T-0169 closes, because kluster deploy refuses uncommitted changes (D-0102) and the task is done only once the live step passes." So when one task both changes a file and holds the live run that proves it, commit its change by hand, deploy, and close the task once the live step passes.

S-0071 did the same for T-0310's deploy script and T-0312's docs: "T-0310's script and T-0312's docs are committed by hand on the story branch before their tasks close: the kluster deploy needs a clean, committed head, and the tasks close only after the live runs."

S-0076 did the same for T-0351: "`keep/TESTING.md` was committed with a plain git commit before T-0351 closed, because the kluster deploy refuses a worktree with uncommitted changes."

S-0083 split its last task the same way: "Split T-0391: closing I-0061 needs the live deploy and checks, which need T-0391's commit first. T-0391 keeps the golden-path and docs change; new T-0430 (after T-0391) deploys, checks, and closes I-0061 and I-0078." So closing an issue whose fix is proven live belongs in the live-run task too.

S-0118 ran its before-fix deploy the same way, and kept it with the story's agent: "The kluster deploy and checks of T-0494's step are run by the story's agent once T-0493 and T-0494 are committed, so the before-fix run shows T-0493's lines; task sub-agents do not call kluster tools." So a task sub-agent hands back committed work, and the story's agent deploys and checks it.

Source: S-0058 (`wip/archive/agents/S-0058.md` § Decisions), T-0249, T-0275; S-0029 (`wip/archive/agents/S-0029.md` § Decisions), T-0169; S-0071 (`wip/archive/agents/S-0071.md` § Decisions), T-0310, T-0312; S-0076 (`wip/archive/agents/S-0076.md` § Decisions), T-0351; S-0083 (`wip/archive/agents/S-0083.md` § Decisions), T-0391, T-0430; S-0118 (`wip/archive/agents/S-0118.md` § Decisions), T-0493, T-0494.
