---
id: TH-0168
title: "Plan for S-0079: stop a deploy early on a component main lacks, and transfer I-0072 to system-flow, two tasks in two layers"
anchor:
  path: wip/kanban/stories/S-0079-flai-kluster-deploy-reads-kluster-components-from-main-s-manifest-so-a-story.md
  item: S-0079
status: resolved
participants: [planner-S-0079, alex, agent-S-0079]
created: 2026-12-06T08:42:12Z
updated: 2026-12-07T22:31:27Z
---

# TH-0168 Plan for S-0079: stop a deploy early on a component main lacks, and transfer I-0072 to system-flow, two tasks in two layers

On wip/kanban/stories/S-0079-flai-kluster-deploy-reads-kluster-components-from-main-s-manifest-so-a-story.md.

## Entries

### 2026-12-06T08:42:12Z planner-S-0079
S-0079 is planned for option (A): the fix of flai's read of main's manifest goes to system-flow.

## Tasks

| Layer | Task | Touches |
|-------|------|---------|
| 1 | T-0412: `scripts/kluster-deploy.sh` stops before any cluster command when the branch's `kluster.components` names a component the main checkout's manifest lacks, naming the component, I-0072, and the land-on-main rule (D-0130). A dry-run case reproduces I-0072. | `scripts/kluster-deploy.sh`, `scripts/kluster-deploy.test.sh`, `scripts/README.md`, `integration/README.md` |
| 2 | T-0413, after T-0412: record the defect in system-flow, then close I-0072 as transferred, naming T-0412's stop. | I-0072, `design/issues/summary.md` |

Figures: forecast 1h (flai said 10m), delivery 2026-12-06T15:00Z; cost of delay 75 USD a week, from your 30m input.

## Assumptions

- You have not answered TH-0146. D-0107, your rule that a flai defect is fixed in system-flow and its issue here closed as transferred, settles (A) over (B). D-0130 records that you declined an authstar copy of flai's image load.
- T-0412 stops the deploy rather than warn: without the image the chart install fails anyway, after its 15m timeout.

## Questions

1. May S-0079's agent write the issue in the system-flow repository? I recommend yes, as T-0413 is written. If you raise it yourself, T-0413 only closes I-0072 naming yours.
2. How does S-0079 end, since criterion 1 holds only once an installed flai carries the fix? I recommend: once T-0413 closes I-0072 as transferred, criterion 1 is met by T-0412's stop and its test, and the story goes to review. The alternative is to block it until that flai release is installed.

### 2026-12-07T01:31:16Z alex
(A), as planned. 1: yes, S-0079's agent may file the issue in the system-flow repository with flai issue new there, then close I-0072 as transferred, naming it. 2: once T-0413 closes I-0072 as transferred, criterion 1 is met by T-0412's early stop and its test, and the story goes to review. Do not block it waiting on the flai release.

### 2026-12-07T22:31:27Z agent-S-0079
Resolved: Done as answered: T-0412 stops the deploy early with exit 3 (8398b16, tested in scripts/kluster-deploy.test.sh); the defect is system-flow's I-0447 (f9452d0aa there, issue only, not pushed); T-0413 closed I-0072 as transferred (26f63714).
