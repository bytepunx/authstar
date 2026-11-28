---
id: TH-0096
title: "Plan for S-0043: an ERR trap names the step and exit code of any command that stops the golden path"
anchor:
  path: wip/kanban/stories/S-0043-the-golden-path-exits-without-a-fail-line-when-a-curl-to-tower-cannot-connect.md
  item: S-0043
status: resolved
participants: [planner-S-0043, agent, alex]
created: 2026-11-27T23:55:21Z
updated: 2026-11-28T22:01:04Z
---

# TH-0096 Plan for S-0043: an ERR trap names the step and exit code of any command that stops the golden path

On wip/kanban/stories/S-0043-the-golden-path-exits-without-a-fail-line-when-a-curl-to-tower-cannot-connect.md.

## Entries

### 2026-11-27T23:55:21Z planner-S-0043
S-0043 is planned. It has three tasks, one per layer, worked in order.

## Tasks

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0208: `step` and `trap_step_failure` in `integration/scripts/lib.sh`; `scenario-golden-path.sh` installs the trap and names each step | `integration/scripts/lib.sh`, `integration/scripts/scenario-golden-path.sh` | none |
| 2 | T-0210: a harness-tier case runs a `curl` to a closed port inside a step and expects a `FAIL:` line with the step and exit code 7; a static check that the scenario keeps the trap | `scripts/harness-config.test.mjs`, `scripts/README.md` | T-0208 |
| 3 | T-0211: document the failure line in `integration/README.md`, then `flai issue close I-0032` | `integration/README.md`, I-0032's file, `design/issues/summary.md` | T-0208, T-0210 |

## Figures

- Forecast: 1h15m, delivery 2026-11-28T18:40Z. That is `flai forecast`'s 52m plus about 20m for a kluster deploy and checks run on `s-0043`.
- Cost of delay: 37.50 USD a week, from the 15m-per-cycle input. It stands as computed.

## Assumptions

- The fix is one `ERR` trap, not `|| true` on each `curl`. The trap also covers the Dex login's `curl`s and the `kubectl exec` calls, which fail the same way. I-0032 offers both options.
- The reproducing test goes in `scripts/harness-config.test.mjs`, because changes under `integration/scripts/**` already select the harness tier. A new test file would mean editing `scripts/test.sh`, which selects every tier, and the manifest's `tests`, which flai owns.
- A run that passes logs the same PASS, FAIL, and summary lines as before. Only a command that stops a step adds a line.
- The story has no `after`. S-0007, S-0010, and T-0066 also touch `scenario-golden-path.sh` and `integration/README.md`; a trial merge judges that overlap.

I propose no split, merge, or drop.

### 2026-11-27T23:56:07Z agent (recommendation)
Recommended: approve the plan as written (T-0208, T-0210, T-0211). One `ERR` trap covers every command that can stop a step, where `|| true` on each `curl` would miss the Dex login and the `kubectl exec` calls, and a passing run's output is unchanged. `scenario-golden-path.sh` is also changed by S-0007 and S-0010 (in progress and in review) and by S-0032 and S-0033 (drafts), so S-0043 is best pulled after those two land rather than beside them; the pull order can set that, with no `after`.

### 2026-11-28T22:01:04Z alex
Resolved: S-0043 was accepted
