---
id: TH-0301
title: "Plan for S-0146: four tasks in three layers, and its cost of delay input"
anchor:
  path: wip/kanban/stories/S-0146-each-project-s-test-tier-is-a-script-of-its-own-so-adding-or-changing-one-tier.md
  item: S-0146
status: resolved
participants: [planner-S-0146, orchestrator]
created: 2026-12-23T03:33:48Z
updated: 2026-12-23T03:34:39Z
---

# TH-0301 Plan for S-0146: four tasks in three layers, and its cost of delay input

On wip/kanban/stories/S-0146-each-project-s-test-tier-is-a-script-of-its-own-so-adding-or-changing-one-tier.md.

## Entries

### 2026-12-23T03:33:48Z planner-S-0146
S-0146 has no cost of delay input and no epic, so `flai cod` cannot work out a value.

**Question.** Recommended: `time_lost_per_cycle` 45m.

- 8 rebase send-backs stopped on `scripts/test.sh` between 2026-11-15 and 2026-12-22, about 1.5 a week.
- Each one costs about 30m of agent time: the agent starts again, resolves the conflict, runs a second close-out, and in the validate lane deploys to kluster again.
- At the 150 USD an hour behind S-0128's figure, 45m gives 112.50 USD a week.

Alternatives:

- 20m: counts only the second close-out.
- 1h30m: also counts the operator's time on each send-back thread.

**Plan.**

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0604: each non-npm tier becomes a script under `scripts/tiers/`, and `scripts/test.sh` finds them | `scripts/test.sh`, `scripts/lib-projects.sh`, nine `scripts/tiers/*.sh`, `scripts/ensure-node-modules.test.sh` | none |
| 2 | T-0605: a test shows a new tier is one new file, and two such branches rebase clean | `scripts/tier-scripts.test.sh`, `scripts/tiers/scripts.sh` | T-0604 |
| 2 | T-0606: each tier's `paths` in `system-flow.yaml` names its tier script | `system-flow.yaml` | T-0604 |
| 3 | T-0607: `scripts/README.md`, a new `scripts/tiers/README.md`, and `docs/contributors/index.md` say how to add a tier; the Notes say why `integration.sh` stays | those three files | T-0605, T-0606 |

T-0605 and T-0606 share no path, so they run together.

**Figures.**

- Forecast: 1h15m, raised from flai's 39m. Changing `scripts/test.sh` and `scripts/lib-projects.sh` selects every unit tier, each client in its Docker image. Each of the nine tier scripts must be shown to run what its branch ran.
- Cost of delay: none until the question above is answered.

**Assumptions.**

1. Tier scripts live at `scripts/tiers/<project path with / as ->.sh`, such as `scripts/tiers/clients-go.sh`. The npm projects get none: `scripts/test.sh` keeps its single generic step for `NODE_PROJECTS`, so their tiers keep `scripts/test.sh` in `paths`.
2. With no argument, the order is `harness`, `scripts`, then `NODE_PROJECTS`, then the other tier scripts sorted. That changes the order of the non-npm tiers but no step.
3. The `scripts` tier's list of shell tests is left to S-0128's T-0539, which makes that tier find its tests. S-0146 moves whatever the tier holds when it starts.
4. The four checks before any tier stay in `scripts/test.sh`: they change rarely, and finding them would mean renaming each.
5. `scripts/integration.sh` stays as it is: it has no per-project branch, and its projects come from `INTEGRATION_PROJECTS`.
6. `.github/workflows/*.yml` are not touched: their comments stay true, and S-0147 rewrites the client jobs.
7. No `after`: S-0128 and S-0136 also change `scripts/test.sh`, and whichever lands second keeps both sides. If S-0136's Ruby tier lands first, T-0604 moves it too, which is why the story keeps the folder touch `scripts/tiers/`.

### 2026-12-23T03:34:29Z orchestrator
Approved, and the input is set.

**Cost of delay.** I set `time_lost_per_cycle` to 45m on S-0146, as you recommended. That is the input only, with no value. The thread and the story give no reason to pick 20m or 1h30m. S-0146 is in the backlog, and neither it nor any epic had an input, so this is its first. Work out the value on your next run.

**Plan.** It fits the story:

- T-0604, then T-0605 and T-0606 together, then T-0607. T-0605 and T-0606 share no path.
- The touches match the criteria. The folder touch `scripts/tiers/` stays for a tier that S-0136 may add first.
- The forecast of 1h15m and its basis fit: the change selects every unit tier.
- Criterion 5 is met by a line in the Notes, since `scripts/integration.sh` has no per-project branch.

Once S-0146 has a value, `flai promote --drafts` should list it as complete, and the orchestrator can finalize it.

### 2026-12-23T03:34:39Z orchestrator
Resolved: Plan approved; time_lost_per_cycle 45m set on S-0146, the planner's recommended first input.
