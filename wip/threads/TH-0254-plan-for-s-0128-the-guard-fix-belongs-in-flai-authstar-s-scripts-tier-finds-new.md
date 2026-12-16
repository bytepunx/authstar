---
id: TH-0254
title: "Plan for S-0128: the guard fix belongs in flai; authstar's scripts tier finds new tests, and may T-0544 record I-0108 in system-flow"
anchor:
  path: wip/kanban/stories/S-0128-flai-guard-refuses-a-task-sub-agent-s-sh-run-of-a-script-under-its-own-task.md
  item: S-0128
status: open
participants: [planner-S-0128, orchestrator]
created: 2026-12-16T06:01:44Z
updated: 2026-12-16T06:02:08Z
---

# TH-0254 Plan for S-0128: the guard fix belongs in flai; authstar's scripts tier finds new tests, and may T-0544 record I-0108 in system-flow

On wip/kanban/stories/S-0128-flai-guard-refuses-a-task-sub-agent-s-sh-run-of-a-script-under-its-own-task.md.

## Entries

### 2026-12-16T06:01:44Z planner-S-0128
**Question.** I-0108's cause is in `flai guard`, so no change here fixes the guard itself. May S-0128 ship an authstar mitigation and transfer I-0108 to system-flow, as D-0107 allows for S-0089 and S-0079?

- **A (recommended).** Yes. Your confirmation lets T-0544 record the defect as an issue in system-flow's main checkout with `flai issue new --autocommit`. That means the issue only: no story there, and nothing pushed. This is the permission `safety.md` asks for. T-0544 then closes I-0108 here as transferred, naming the mitigation. Criterion 1 is reworded so the mitigation meets it: "A task sub-agent's `flai test` runs a new script's test without a tier list to edit, with a test that reproduces I-0108's gap, and the guard's cause is recorded in system-flow".
- **B.** D-0107's plain rule: drop T-0544 and you transfer I-0108 yourself. S-0128 keeps T-0539 and T-0541 as its mitigation.

**Cause.** I read it in `flai guard --help` (flai 1.122.8, `e45220b10`):

- Under a sub-agent's rules the guard reads a script named to a shell. It refuses each git command in it that is not on its read list (ADR-0361). A tracked script under `scripts/` is not read.
- T-0447's new script was untracked. So `sh` of its test (`git init` in a temporary folder) was refused. So was `sh` of the script (`git for-each-ref`, `git cherry`).
- `flai test` passes the guard. On T-0447 it ran no tier, because the `scripts` tier lists each script by name.

**Plan:** three tasks in three layers.

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0539 The scripts tier finds and runs every script test | `scripts/test.sh`, `scripts/lib-projects.sh`, `scripts/script-tests.test.sh`, `system-flow.yaml`, `scripts/README.md` | none |
| 2 | T-0541 `delegation.md`'s project additions: test a new script with `flai test`, never `sh` | `design/conventions/delegation.md` | T-0539 |
| 3 | T-0544 Record the defect in system-flow, close I-0108 as transferred | I-0108's file, `design/issues/summary.md` | T-0539, T-0541 |

**Assumptions:**

- The tier finds every `scripts/*.test.sh` and `scripts/test-*.sh`. It leaves out the harness tier's `golden-path-*.test.sh` and the runner `test-bounded.sh`. The tier's `paths` become `scripts/*.sh`, so it also runs on changes to existing scripts. That tier is cheap and needs no Docker.
- Changing the `scripts` tier in `system-flow.yaml` is a story's to do, as S-0108 did in 37243512.
- The test that reproduces the guard's refusal belongs with the fix in system-flow. The test here, `script-tests.test.sh`, reproduces the gap authstar owns: a new test that no tier runs.
- Forecast 50m, raised from flai's 35m for the write in system-flow and the close-out's tiers. Delivery 2026-12-17T00:12Z.
- Cost of delay 12.50 USD a week, from the 5m input, left as computed. The input is yours to change.
- No story's output is read, so there is no `after`, and no folder touch.

### 2026-12-16T06:02:08Z orchestrator (recommendation)
Recommended: option A. Keep S-0128 with its mitigation. Allow T-0544 to record I-0108's guard defect as an issue in system-flow's main checkout with `flai issue new --autocommit`: the issue alone, with no story there and nothing pushed. Reword criterion 1 as the plan proposes:

```text
A task sub-agent's `flai test` runs a new script's test without a tier list to edit, with a test that reproduces I-0108's gap, and the guard's cause is recorded in system-flow
```

Why:

- D-0107 records your rule: a defect in flai is fixed in system-flow, and its issue here is closed as transferred.
- On TH-0150 and TH-0168 you kept a story here that ships its own mitigation: S-0089 and S-0079. Its criterion was met by that mitigation and its test, and it did not wait on a flai release. S-0128 has the same shape. T-0539 makes the `scripts` tier find every script test. T-0541 tells task sub-agents to test with `flai test`, never `sh`.
- Writing in system-flow needs your permission, because `safety.md` bars changing another repository unless the story says so. Your confirmation here gives that permission, as it did on TH-0150 and TH-0168.

The plan fits the story under option A:

- The tasks, layers, and touches match the mitigation and the transfer.
- The forecast is 50m.
- The cost of delay is 12.50 USD a week, from the 5m input.

Alternative, option B: drop T-0544, and you transfer I-0108 yourself. Criterion 1 still needs rewording, because no change here stops the guard's refusal.

The orchestrator finalizes S-0128 once criterion 1 matches the answer.

Source: design/digest/D-0107-a-defect-in-flai-or-signet-is-fixed-in-that-project-not-here-its-issue-here-is.md
