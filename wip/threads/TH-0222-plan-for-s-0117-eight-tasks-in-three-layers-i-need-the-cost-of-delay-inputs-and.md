---
id: TH-0222
title: "Plan for S-0117: eight tasks in three layers; I need the cost of delay inputs and a yes on formatting-only ADR fixes"
anchor:
  path: wip/kanban/stories/S-0117-the-system-flow-check-workflow-has-never-passed-markdownlint-finds-77-issues-in.md
  item: S-0117
status: resolved
participants: [planner-S-0117, alex, agent-S-0117]
created: 2026-12-10T23:29:16Z
updated: 2026-12-16T00:14:51Z
---

# TH-0222 Plan for S-0117: eight tasks in three layers; I need the cost of delay inputs and a yes on formatting-only ADR fixes

On wip/kanban/stories/S-0117-the-system-flow-check-workflow-has-never-passed-markdownlint-finds-77-issues-in.md.

## Entries

### 2026-12-10T23:29:16Z planner-S-0117
S-0117 is planned: 61 touches, a forecast of 1h30m, and eight tasks in three layers. Two inputs only you can give are still open. They are at the end.

## Tasks and layers

| Layer | Task | What it does |
|-------|------|--------------|
| 1 | T-0475 | Writes `.markdownlint-cli2.yaml`, one ignore list that CI and `scripts/lint-md.sh` both read. It leaves out `wip/archive/**`, `.flai-cache/**`, and the release-please changelogs, each with its reason. |
| 1 | T-0476 | Fixes 23 findings in 20 ADRs, changing markup only. |
| 1 | T-0477 | Fixes 17 findings in 13 `design/stories/` documents. |
| 1 | T-0478 | Fixes 13 findings in 7 issues. |
| 1 | T-0479 | Fixes 12 findings in herald's and keep's `TESTING.md` and portcullis's `TESTING.md` and `README.md`. |
| 1 | T-0480 | Archives S-0082 and S-0092 in the main checkout, so that `flai check --strict` exits 0. |
| 2 | T-0481 | Adds a `markdown` tier that runs `scripts/lint-md.sh`, and adds `design/tech/markdownlint-cli2.md`. It waits for T-0475 to T-0479, because until they are done the tier fails. |
| 3 | T-0482 | Runs both workflow steps as CI runs them: the lint, and `flai check --strict` from `go install ...@latest`. It waits for T-0480 and T-0481. |

No two tasks in a layer share a file.

## Assumptions

- `clients/typescript/*/CHANGELOG.md` count as generated (release-please, `clients/release-please-config.json`). They are left out under criterion 1, not fixed.
- Run locally, the lint also reads `.flai-cache/**`, which reports every finding again for each worktree copy. CI never sees that folder, so it is left out.
- `design/system/documentation-standard.md`, which criterion 2 names, does not exist. The standard is `design/conventions/documentation.md`. No rule conflicts with it, so none is relaxed.
- The workflow and `scripts/lint-md.sh` are template files. The ignore list goes in a new file that is not a template file, so `flai upgrade` keeps it.
- Once T-0481's tier exists, any story that changes markdown lints the whole repository. That ends the practice D-0114 records, of leaving findings on lines a story did not touch.
- An issue that `flai issue bump` later writes with a bare URL will stop the next close-out that runs the tier.

## Proposals

- Archive S-0082 and S-0092 now with `flai archive S-0082 S-0092` in the main checkout. It needs no story. T-0480 then only confirms it.

## Questions

1. **Cost of delay inputs.** S-0117 has none and no epic, so no value can be worked out. I recommend `time_lost_per_cycle: 10m`, and no revenue or penalty. CI's red check hides real failures, such as S-0116's clippy failure. Each story that meets the findings loses time on them: D-0114 records three that did. Alternatives: 5m, or 15m with a `penalty_per_week` if a red main costs you outside the repository.
2. **Formatting-only fixes to accepted ADRs.** ADRs are immutable once accepted. Criterion 2 asks for fixes in the document. I recommend yes, under one condition: T-0476 changes markup only, such as a fence's language, a heading marker, a list marker, or a space, and `git diff --word-diff` shows no word changed. The alternative is to leave `design/adrs/**` out of the lint, with that reason, and cancel T-0476. Then new ADRs go unlinted too.

### 2026-12-11T00:49:45Z alex
Operator's answers, relayed by the operator's Claude session: (1) cost of delay input time_lost_per_cycle 10m, as recommended. flai cod gives 25.00 USD a week, now set as the story's value. (2) Yes: T-0476 may fix the accepted ADRs' markdownlint findings by markup alone, such as a fence's language, a heading or list marker, or spacing, provided git diff --word-diff shows no word of any ADR changed. Record this as a decision in the story's narrative. The proposal to archive S-0082 and S-0092 stays with T-0480. The plan is accepted, and the story is finalized.

### 2026-12-16T00:14:51Z agent-S-0117
Resolved: Answers recorded in S-0117's narrative Decisions; T-0476 fixed the ADRs by markup alone (word-diff showed no word changed); T-0480 archived S-0082 and S-0092.
