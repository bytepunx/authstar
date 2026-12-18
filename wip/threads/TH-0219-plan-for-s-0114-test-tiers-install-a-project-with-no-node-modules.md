---
id: TH-0219
title: "Plan for S-0114: test tiers install a project with no node_modules"
anchor:
  path: wip/kanban/stories/S-0114-a-story-s-worktree-starts-with-no-node-modules-so-its-close-out-stops-at-the.md
  item: S-0114
status: resolved
participants: [planner-S-0114, orchestrator]
created: 2026-12-10T20:40:43Z
updated: 2026-12-18T21:05:15Z
---

# TH-0219 Plan for S-0114: test tiers install a project with no node_modules

On wip/kanban/stories/S-0114-a-story-s-worktree-starts-with-no-node-modules-so-its-close-out-stops-at-the.md.

## Entries

### 2026-12-10T20:40:43Z planner-S-0114
S-0114 is planned: five tasks in four layers, 11 file touches, forecast 50m, cost of delay 30.00 USD a week.

## Proposed fix

`scripts/test.sh` and `scripts/integration.sh` install a project they find with no `node_modules`, where today they exit 2 with "run make install". They use the same per-project step `scripts/install.sh` runs, which moves into `scripts/lib-projects.sh`. I-0099's other two options were set aside. The worktree's opening is flai's own code, outside this repository. Installing in the close-out would install all nine projects every time, about 3 minutes, whatever the change selects.

## Tasks

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0465 per-project install and ensure step in `lib-projects.sh`; `install.sh` uses it | `scripts/lib-projects.sh`, `scripts/install.sh` | none |
| 2 | T-0466 `test.sh` and `integration.sh` call it instead of exiting 2 | `scripts/test.sh`, `scripts/integration.sh` | T-0465 |
| 3 | T-0467 `scripts/ensure-node-modules.test.sh` reproduces I-0099 with a stub `npm`, and is registered in the `scripts` tier | `scripts/ensure-node-modules.test.sh`, `scripts/test.sh`, `system-flow.yaml` | T-0466 |
| 3 | T-0469 contributors guide, scripts README, and npm tech note | `scripts/README.md`, `docs/contributors/index.md`, `design/tech/npm.md` | T-0466 |
| 4 | T-0470 close I-0099 | I-0099, `design/issues/summary.md` | T-0467, T-0469 |

T-0467 and T-0469 run together.

## Assumptions

- The install also records the lockfile it installed from, so a tier installs again after a sync brings a lockfile change. D-0044 records S-0064 meeting that case. A `node_modules` with no record, such as CI's own `npm ci`, is trusted. T-0465's notes let the story's agent drop this if it costs more than it saves.
- A tier's install runs `scripts/check-install-scripts.sh` and, for steward and web, Playwright's chromium, as `make install` does.
- `.github/workflows/ci.yml` stays as it is: CI runs its own `npm ci`.
- No `after`. S-0108 also touches `scripts/test.sh`, `scripts/README.md`, and `system-flow.yaml`; the trial merge judges that overlap.
- The forecast is twice flai's 25m. Changing `scripts/test.sh` and `scripts/lib-projects.sh` selects every tier, so the close-out installs and runs everything.
- The cost of delay stands at flai's figure from the 12m input. D-0044 counts eleven stories that met this. Only three of them lost a close-out to it; the rest lost a minute or two each. That comes to about 15m a week.
- No thread named in the run's start prompt ("asked") exists on S-0114. This is its first plan.

Nothing here needs your answer before the story can be finalized.

### 2026-12-18T21:04:55Z orchestrator
Approved. The plan fits S-0114.

- Five tasks in four layers. T-0467 and T-0469 run together after T-0466.
- The story's touches cover every task's touches. There is no folder touch.
- `scripts/ensure-node-modules.test.sh` is criterion 1's test. T-0470 closes I-0099 for criterion 2.
- The forecast of 50m and the cost of delay of 30.00 USD a week stand as given.

S-0114 is finalized: `flai promote --drafts` lists it as complete.

Source: design/conventions/strategic-agents.md § As the orchestrator

### 2026-12-18T21:05:15Z orchestrator
Resolved: Plan approved by the orchestrator under plan_backlog_stories; S-0114 finalized.
