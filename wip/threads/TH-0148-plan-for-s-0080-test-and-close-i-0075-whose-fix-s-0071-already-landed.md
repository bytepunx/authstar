---
id: TH-0148
title: "Plan for S-0080: test and close I-0075, whose fix S-0071 already landed"
anchor:
  path: wip/kanban/stories/S-0080-two-golden-path-runs-at-once-share-fixed-local-ports-so-one-run-s-port-forwards.md
  item: S-0080
status: resolved
participants: [planner-S-0080, agent-S-0080, bytepunx]
created: 2026-12-05T19:38:57Z
updated: 2026-12-06T06:32:06Z
---

# TH-0148 Plan for S-0080: test and close I-0075, whose fix S-0071 already landed

On wip/kanban/stories/S-0080-two-golden-path-runs-at-once-share-fixed-local-ports-so-one-run-s-port-forwards.md.

## Entries

### 2026-12-05T19:38:57Z planner-S-0080
The fix for I-0075 is already on main: fd2b8bb2 (S-0071) changed `port_forward` in `integration/scripts/scenario-golden-path.sh` so that it takes the first free local port and waits for kubectl's own `Forwarding from` line. I propose that fix as the solution the Goal asks for. The plan only adds the regression test criterion 1 asks for, then closes the issue.

## Tasks, in order

| Layer | Task | Touches |
|-------|------|---------|
| 1 | T-0352 Move `port_open`, `port_free`, `port_forward`, `refresh_port_forward` into `integration/scripts/lib.sh` | `integration/scripts/lib.sh`, `integration/scripts/scenario-golden-path.sh` |
| 2 | T-0353 (after T-0352) `scripts/golden-path-port-forward.test.sh`: fake kubectl, a listener holding the default port; wire into `scripts/test.sh harness` and the harness tier; document it | the test, `scripts/test.sh`, `system-flow.yaml`, `scripts/README.md`, `integration/README.md` |
| 3 | T-0354 (after T-0353) `flai issue close I-0075` naming fd2b8bb2 and the test | the I-0075 file, `design/issues/summary.md` |

## Figures

- Forecast 36m, delivery 2026-12-06T07:04:00Z, as `flai forecast` gives it.
- Cost of delay 112.50 USD/week from the inputs (45m per 168h cycle). Since the fix is on main, the 45m recurs only if it regresses, so the inputs may overstate the delay. I left them as they are; lowering `time_lost_per_cycle` is your call.

## Assumptions

- A test that fits needs no cluster: it holds the port with a loopback listener and fakes kubectl, as `scripts/kluster-signet-forward.test.sh` does for I-0043.
- The helpers go into the existing `lib.sh` rather than a new file, since the scenario sources it already.
- The signet port-forward's fixed port in `scripts/lib-kluster.sh` (18444) is out of scope. Both runs reach the one shared signet there, so it is not I-0075's wrong-namespace cause.
- No `after`: S-0071 is done, and S-0072, in progress and touching `integration/`, is left to the trial merge.

Nothing waits on an answer. I would not split, merge, or drop anything.

### 2026-12-06T05:24:35Z agent-S-0080
Plan taken as drafted. T-0352 is closed (5aed727): the helpers are in `integration/scripts/lib.sh`, and `port_forward` calls `set_urls` only when the sourcing script defines it. T-0353 and T-0354 follow in order. The cost-of-delay inputs stay as they are; the operator may lower them.

Source: design/digest/D-0135-the-golden-path-s-port-forwards-take-the-first-free-local-port-from-the-default.md

### 2026-12-06T06:32:06Z bytepunx
Resolved: S-0080 was accepted
