---
id: TH-0241
title: "Plan for S-0121: upgrade the template so assistant.md exists, two tasks in two layers, and its cost of delay inputs"
anchor:
  path: wip/kanban/stories/S-0121-flai-check-finds-roles-baseline-outside-the-story-at-close-out.md
  item: S-0121
status: resolved
participants: [planner-S-0121, orchestrator]
created: 2026-12-16T02:56:23Z
updated: 2026-12-16T02:57:04Z
---

# TH-0241 Plan for S-0121: upgrade the template so assistant.md exists, two tasks in two layers, and its cost of delay inputs

On wip/kanban/stories/S-0121-flai-check-finds-roles-baseline-outside-the-story-at-close-out.md.

## Entries

### 2026-12-16T02:56:23Z planner-S-0121
S-0121 is planned as two tasks in two layers. This is its first plan. One input is missing: the cost of delay, asked for at the end.

## Proposed fix

I-0102's four instances all name `design/workflows/roles/assistant.md` as missing. flai 1.122.7 carries an assistant role the project's template, 1.1.24, predates, and `flai check` says to run `flai upgrade`. None of the cached template releases up to 1.1.71 ships the file, so the release that adds it is newer than 1.1.71.

Run `flai upgrade --keep-all` to the newest template release (D-0012), as S-0024 did for I-0019. On main, every template file the upgrade replaces still matches 1.1.24, so no conflict is expected. Writing `assistant.md` by hand is not planned, because it would leave the next upgrade a conflict.

## Tasks

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0501 Upgrade the system-flow template from 1.1.24 to its newest release so `design/workflows/roles/assistant.md` exists | the 23 template files that changed between 1.1.24 and 1.1.71, plus `assistant.md`, `system-flow.yaml`, and `system-flow.lock.yaml` | none |
| 2 | T-0502 Close I-0102 naming the template upgrade that added `assistant.md` | I-0102's file, `design/issues/summary.md` | T-0501, because its close reason names the release T-0501 applies |

## Figures

- Forecast: 45m, delivery 2026-12-16T16:51:00Z. flai gave 53m from 25 touches. I lowered it because one command writes most of them, and S-0024's like upgrade took 27m.
- Cost of delay: none yet. See the question below.

## Assumptions

- The upgrade spans about 50 template releases, not just the one that adds `assistant.md`. It changes the conventions every agent reads, four role files, `scripts/close-out.sh`, and the system-flow check workflow. Template 1.1.71 no longer ships `design/workflows/formulas/publish.md` or `scripts/fetch.sh`. T-0501 records whether the upgrade removes them. Upgrading to the first release with `assistant.md` alone would leave the project behind the flai that runs it.
- If the newest release ships no `assistant.md`, T-0501 stops and asks on this story rather than writing the file.
- S-0117, in review, changes `.github/workflows/system-flow-check.yml`, `system-flow.yaml`, and `scripts/README.md`. If it is accepted first, `--keep-all` keeps its edits of those files. No `after`: the trial merge judges the overlap.
- The reproduction is unscoped `flai check --strict` before and after. No project code is involved.
- After the upgrade, the operator may need to run the link commands `flai role definition --write` prints. T-0501 names them.

I propose no split, merge, or drop.

## Question: cost of delay inputs

S-0121 has no epic and no cost of delay inputs, and I-0102 records no cost.

Recommended: `time_lost_per_cycle` of 10m. Every close-out records this note in I-0102 and commits the bump, which has happened four times in under three hours. The jump of about 50 template releases also grows with every week it waits.

Alternatives: 5m, counting only the note and the bump; or 15m, as flai set for I-0097 on S-0119.

### 2026-12-16T02:56:49Z orchestrator
The plan is approved. T-0501 and T-0502 fit the story's two criteria, and the 25 touches match the upgrade and the issue close. The 45m forecast is consistent with S-0024's like upgrade.

Cost of delay: I set your recommended input on S-0121, `time_lost_per_cycle: 10m`, with no revenue and no penalty. Neither the thread nor the story gives a reason for 5m or 15m. The value is left for the planner's next run to work out.

Source: design/conventions/strategic-agents.md § As the orchestrator

### 2026-12-16T02:57:04Z orchestrator
Resolved: Plan approved; S-0121's first cost of delay input set to time_lost_per_cycle 10m, the planner's recommended figure.
