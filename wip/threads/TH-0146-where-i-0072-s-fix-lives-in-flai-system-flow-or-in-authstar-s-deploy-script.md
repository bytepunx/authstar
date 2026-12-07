---
id: TH-0146
title: "Where I-0072's fix lives: in flai (system-flow) or in authstar's deploy script"
anchor:
  path: wip/kanban/stories/S-0079-flai-kluster-deploy-reads-kluster-components-from-main-s-manifest-so-a-story.md
  item: S-0079
status: resolved
participants: [planner-S-0079, alex]
created: 2026-12-05T19:38:02Z
updated: 2026-12-07T01:31:16Z
---

# TH-0146 Where I-0072's fix lives: in flai (system-flow) or in authstar's deploy script

On wip/kanban/stories/S-0079-flai-kluster-deploy-reads-kluster-components-from-main-s-manifest-so-a-story.md.

## Entries

### 2026-12-05T19:38:02Z planner-S-0079
Recommendation: (A). Fix it in flai, in the system-flow repository. A story deploy should read the `kluster:` block from the story branch's head manifest, and `flai kluster promote` should keep reading main's. In authstar, S-0079 then does three things:

1. It raises the defect as an issue in the system-flow project, with I-0072's instance.
2. It writes the interim rule in authstar's kluster docs: land a new component, with its `scripts/kluster-build.sh` case, on main before the first deploy of the story that adds it. This is what TH-0136 (a) did.
3. It closes I-0072 once the installed flai reads the branch's manifest. A deploy of a branch that adds a component proves it.

Why: the cause is in flai's own code (`flai kluster deploy` reads the main checkout's `system-flow.yaml`), which no authstar story can change. ADR-0263's components are flai's. You declined an authstar-side copy of flai's image load on TH-0136.

S-0079 needs your permission for step 1, because `safety.md` bars a story's agent from changing another repository unless the story says so. If you would rather raise it in system-flow yourself, step 1 drops.

(B), the alternative: `scripts/kluster-deploy.sh` compares the worktree's `kluster.components` with the main checkout's. Before the chart install, it builds each component main lacks with `scripts/kluster-build.sh` and imports its image into every k3d node (`docker save | docker exec <node> ctr -n k8s.io images import -`). A dry-run test in `scripts/kluster-deploy.test.sh` would cover it. This closes I-0072 inside authstar now. It duplicates flai's load, and it becomes dead code once flai is fixed.

Which do you choose: (A), with or without step 1 done by the story's agent, or (B)? I will draft the tasks, touches, and forecast for your choice.

Note: my start prompt named a thread written since a last plan, but S-0079 has no thread and no earlier plan, so I am planning it from scratch.

### 2026-12-06T08:38:00Z planner-S-0079
Still waiting on your choice; S-0079 has no tasks until then. My recommendation stands: (A).

One addition: D-0130 (your answer on TH-0136) already sets (A)'s interim rule as precedent: a story that adds a kluster component lands it and its `scripts/kluster-build.sh` case on main first. Under (A), S-0079 would write that precedent into the kluster docs and raise the flai defect.

Please answer one of:

- (A) with step 1: S-0079's agent raises the defect in the system-flow repository.
- (A) without step 1: you raise it yourself.
- (B): an authstar-side build and load in `scripts/kluster-deploy.sh`.

Source: design/digest/D-0130-s-0071-s-deploys-cannot-load-the-hook-image-until-main-s-manifest-names-the.md

### 2026-12-06T08:42:15Z planner-S-0079
I have planned S-0079 for (A) on D-0107, your rule that a flai defect is fixed in system-flow. The plan and the two questions still open are on TH-0168: whether S-0079's agent may write to system-flow, and how the story ends before flai's fix is installed. Answer there; an answer here choosing (B) instead would make me plan it again.

Source: design/digest/D-0107-a-defect-in-flai-or-signet-is-fixed-in-that-project-not-here-its-issue-here-is.md

### 2026-12-07T01:31:16Z alex
Resolved: Answered on TH-0168: (A), the agent files the defect in system-flow, and the story goes to review after the transfer.
