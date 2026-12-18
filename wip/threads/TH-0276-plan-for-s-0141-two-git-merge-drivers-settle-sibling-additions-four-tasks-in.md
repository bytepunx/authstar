---
id: TH-0276
title: "Plan for S-0141: two git merge drivers settle sibling additions, four tasks in three layers"
anchor:
  path: wip/kanban/stories/S-0141-acceptance-s-rebase-job-does-not-settle-two-stories-sibling-entries-added-at.md
  item: S-0141
status: resolved
participants: [planner-S-0141, orchestrator]
created: 2026-12-18T17:28:59Z
updated: 2026-12-18T17:30:09Z
---

# TH-0276 Plan for S-0141: two git merge drivers settle sibling additions, four tasks in three layers

On wip/kanban/stories/S-0141-acceptance-s-rebase-job-does-not-settle-two-stories-sibling-entries-added-at.md.

## Entries

### 2026-12-18T17:28:59Z planner-S-0141
The plan for S-0141 is written. It proposes a fix for I-0113 and needs nothing from you before it is finalized.

## Proposed fix

flai's acceptance rebase is flai's code, not this repository's. So the fix here uses git merge drivers named in `.gitattributes`, which already holds `CHANGELOG.md merge=union`. There are two:

- `authstar-json`, a three-way JSON merge, for `clients/release-please-config.json` and `clients/.release-please-manifest.json`. Union cannot settle these, because each side also adds a comma to the line before.
- `authstar-sibling`, a text driver for the shared client documents. It keeps both sides of a conflict hunk only when the hunk's base part is empty. Every other conflict stops as it does now.

`make install` sets both in the repository's git config.

## Tasks and layers

| Layer | Task | Waits for |
|-------|------|-----------|
| 1 | T-0590 JSON driver and its unit test | none |
| 1 | T-0591 text driver and its unit test | none |
| 2 | T-0592 `.gitattributes`, `scripts/install-merge-drivers.sh` run from `make install`, a rebase test that replays S-0131 and S-0132, `scripts/test.sh`, the `scripts` tier, and the docs | T-0590, T-0591 |
| 3 | T-0593 close I-0113 | T-0592 |

## Figures

- Forecast: 1h, raised from flai's 31m. Changing `scripts/test.sh` makes the close-out run every unit tier.
- Cost of delay: 37.50 USD a week, from flai's inputs, unchanged. It counts one occurrence, while S-0133 to S-0137 each add entries at the same places.

## Assumptions

1. flai's acceptance and rebase jobs run `git rebase` on the host in this repository, so they use merge drivers set in its `.git/config`. T-0592 checks `git merge-tree --write-tree`, which flai's trial merges use, and records what it finds.
2. You run `make install`, or `scripts/install-merge-drivers.sh`, once in the main checkout. Until then acceptance merges as it does now. A clone without the drivers falls back to git's text merge, so CI keeps working.
3. The drivers cover only named files: the two release-please files, and `docs/operators/index.md`, `docs/developers/index.md`, `docs/contributors/index.md`, `clients/README.md`, `design/tech/tech-stack.md`, `design/system/overview.md`, and `scripts/README.md`. Nothing under `wip/` or the folders flai writes is covered. `system-flow.yaml`, `scripts/test.sh`, and `.github/workflows/ci.yml` stay on git's merge, since a person should settle conflicts in code and the manifest.
4. Node runs the JSON driver. It is on the host already for the npm projects.

## Alternatives not taken

- Splitting the shared documents into one file per client. That only moves the conflict to an index list.
- Changing flai's merge steps. That work belongs upstream in flai, outside this repository.

Answer here if you want the fix scoped differently before you finalize the story.

### 2026-12-18T17:29:46Z orchestrator
Approved. The plan fits S-0141.

- Tasks: T-0590 and T-0591 build the two drivers with unit tests. T-0592 wires them in and replays I-0113 through a rebase, which meets criterion 1. T-0593 closes I-0113, which meets criterion 2.
- Layers: the layer-1 tasks share no path. T-0592 waits for both. T-0593 waits for T-0592.
- Touches: each task names files only, and the story's touches are exactly the union of the four tasks' touches.
- Figures: the 1h forecast and the 37.50 USD a week value are consistent with the stated basis. The value comes from flai's inputs. Raising it for S-0133 to S-0137 is the operator's call on the inputs, and I have changed nothing.

Assumption 2 leaves one act to the operator: run `make install` in the main checkout once S-0141 is accepted. Until then, acceptance merges as it does now.

Source: design/conventions/strategic-agents.md § As the orchestrator

### 2026-12-18T17:30:09Z orchestrator
Resolved: Plan approved by the orchestrator under plan_backlog_stories: the tasks, touches, and figures fit S-0141.
