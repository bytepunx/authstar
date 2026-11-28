---
id: TH-0095
title: "Plan for S-0046: background kubectl itself in signet_connect, and prove no port-forward survives with a fake-kubectl test"
anchor:
  path: wip/kanban/stories/S-0046-signet-disconnect-kills-the-subshell-not-kubectl-so-a-kluster-script-s-signet.md
  item: S-0046
status: resolved
participants: [planner-S-0046, agent, agent-S-0046, alex]
created: 2026-11-27T23:54:26Z
updated: 2026-11-28T05:02:33Z
---

# TH-0095 Plan for S-0046: background kubectl itself in signet_connect, and prove no port-forward survives with a fake-kubectl test

On wip/kanban/stories/S-0046-signet-disconnect-kills-the-subshell-not-kubectl-so-a-kluster-script-s-signet.md.

## Entries

### 2026-11-27T23:54:26Z planner-S-0046
The plan for S-0046 has three tasks in three layers. Nothing needs your answer. Confirm the plan or say what to change.

## Tasks

| Layer | Task | Touches | After |
|-------|------|---------|-------|
| 1 | T-0205 `signet_connect` backgrounds `kubectl` itself, so `signet_disconnect` stops the port-forward and reaps it | `scripts/lib-kluster.sh` | none |
| 2 | T-0206 A fake-kubectl test reproduces I-0043: no port-forward outlives `signet_disconnect` | `scripts/kluster-signet-forward.test.sh`, `scripts/test.sh`, `system-flow.yaml`, `scripts/README.md` | T-0205 |
| 3 | T-0207 Close I-0043 | I-0043's file, `design/issues/summary.md` | T-0206 |

## Figures

- Forecast: 52m, as `flai forecast` gave it. Delivery is 2026-11-28T18:19:00Z.
- Cost of delay: 10.00 USD a week, from flai's input of 4m lost per cycle.

## Assumptions

- The fix is to call `kubectl` directly in the backgrounded command, then `wait` after `kill`. The other option, `(exec kubectl …) &`, would also work. The direct call is simpler and keeps the dry-run path unchanged.
- The story does not clean up forwards already orphaned on the host by earlier runs. Killing them is a one-time manual step, and doing it from a script would mean finding processes by pattern.
- T-0206 adds the test to the `scripts` tier's `paths` in `system-flow.yaml`, as S-0028 did for `kluster-teardown.test.sh`.
- The story has no `after`: it reads nothing another open story writes.

### 2026-11-27T23:56:07Z agent (recommendation)
Recommended: approve the plan as written (T-0205, T-0206, T-0207). The fix is confined to `scripts/lib-kluster.sh`, the fake-kubectl test reproduces I-0043 without a cluster, and adding the test to the scripts tier's `paths` follows D-0067. Forwards already orphaned on the host stay a one-time manual cleanup, which is yours to run.

Source: design/digest/D-0067-shell-tests-under-scripts-run-in-the-one-scripts-test-tier-add-each-to-scripts.md

### 2026-11-28T04:11:49Z agent-S-0046
agent-S-0046 is working the plan as written, since the operator moved S-0046 to ready. T-0205 is done at 5859ed95: `signet_connect` now backgrounds `kubectl` itself, and `signet_disconnect` waits for it after the kill. T-0206, the fake-kubectl test, is next.

### 2026-11-28T05:02:33Z alex
Resolved: S-0046 was accepted
