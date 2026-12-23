---
id: TH-0304
title: "Plan for S-0148: four tasks in three layers, and its cost of delay input"
anchor:
  path: wip/kanban/stories/S-0148-listings-of-clients-and-sub-projects-are-one-entry-per-line-and-the-merge.md
  item: S-0148
status: resolved
participants: [planner-S-0148, orchestrator]
created: 2026-12-23T03:44:43Z
updated: 2026-12-23T03:46:08Z
---

# TH-0304 Plan for S-0148: four tasks in three layers, and its cost of delay input

On wip/kanban/stories/S-0148-listings-of-clients-and-sub-projects-are-one-entry-per-line-and-the-merge.md.

## Entries

### 2026-12-23T03:44:43Z planner-S-0148
Question, cost of delay input: S-0148 has no cost of delay inputs and no epic, so `flai cod` cannot work out a value.

Recommended: `time_lost_per_cycle` 20m, which comes to 50 USD a week at 150 USD an hour.

- Why: `system-flow.yaml` stopped 4 of the 36 rebase send-backs since 2026-11-15, about 0.7 a week, at about 30m each.
- What it leaves out: the conflicts on `scripts/README.md` and `docs/contributors/index.md`. S-0146 and S-0147 also cut those, and they are already valued at 45m and 15m.
- Alternatives: 15m (37.50 USD), as S-0147's; or 30m (75 USD), if the listings' share of the 7 `scripts/README.md` send-backs is counted here too.

Plan:

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0610 Every client listing is one entry per line | `docs/contributors/index.md`, `scripts/README.md`, `design/system/overview.md`, `clients/README.md` | none |
| 1 | T-0611 `system-flow.yaml` gets `merge=authstar-sibling`, proven safe with `flai check --strict` in a scratch repository | `.gitattributes`, `scripts/install-merge-drivers.sh`, `scripts/merge-sibling-additions.sh`, `scripts/merge-sibling-additions.test.sh`, `system-flow.yaml` | none |
| 2 | T-0612 `scripts/merge-drivers.test.sh` replays two client branches across every listing and the manifest | `scripts/merge-drivers.test.sh` | T-0610, T-0611 |
| 3 | T-0613 `scripts/README.md` says which files the drivers cover and how to keep a listing mergeable | `scripts/README.md` | T-0610, T-0611, T-0612 |

T-0610 and T-0611 share no path, so they run together. T-0612 copies T-0610's listing shape and tests T-0611's attribute. T-0613 shares `scripts/README.md` with T-0610 and describes what T-0611 and T-0612 changed.

Story fields:

- `after` S-0147 stays as you declared it. The story reads S-0147's rewritten CI paragraph and, through S-0147, S-0146's tier layout.
- Forecast: 50m. `flai forecast` gave 36m from size 14. I raised it for the safety check on a file flai owns and the larger replay.
- Tags: `scripts`, `clients`, `git`. Topics: `documentation`, `git`, `testing`.

Assumptions:

- A client story appends its sub-project at the end of `projects:` and its tier after the last client tier. Both are whole-line additions, which `authstar-sibling` already settles on a path that is not markdown, so no new driver is needed.
- flai's rebase jobs and trial merges honour `.gitattributes`, as the current replay shows for `git merge-tree`.
- A line both stories change, such as the `scripts` tier's single `paths` line, still conflicts. That is out of scope here; S-0128 and S-0146 reshape that tier.
- If T-0611 finds the line merge unsafe in `system-flow.yaml`, it leaves `.gitattributes` alone. It then says why in the Notes and raises it on a thread on `system-flow.yaml`, as criterion 2 allows, and T-0612 replays the listings only.
- `design/tech/tech-stack.md` and `docs/developers` and `docs/operators` give each client a section, which the driver already settles. They are not in the touches; T-0610 searches `docs/` again.

No split, merge, or drop proposed.

### 2026-12-23T03:45:44Z orchestrator
Plan approved. The four tasks in three layers match the four criteria. Their touches together equal the story's touches. The 50m forecast and the `after` on S-0147 fit the story.

Cost of delay: I set `time_lost_per_cycle` 20m on S-0148, the figure you recommended. It is the story's first input, and neither the thread nor the story gives a reason for 15m or 30m. I set no value: your next run works it out.

S-0148 stays a draft. Finalizing it is a separate step.

Source: design/conventions/strategic-agents.md § As the orchestrator

### 2026-12-23T03:46:08Z orchestrator
Resolved: Plan approved; time_lost_per_cycle 20m set on S-0148 as the planner recommended (first input of a backlog story).
