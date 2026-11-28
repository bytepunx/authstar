---
id: S-0046
type: story
nature: remediation
title: signet_disconnect kills the subshell, not kubectl, so a kluster script's signet port-forward outlives it
status: done
owner: bytepunx
created: 2026-11-27T23:23:53Z
updated: 2026-11-28T05:02:33Z
transitions:
  - to: ready
    at: 2026-11-28T04:09:59Z
    by: alex
  - to: in-progress
    at: 2026-11-28T04:10:19Z
    by: agent-S-0046
  - to: review
    at: 2026-11-28T04:20:27Z
    by: agent-S-0046
  - to: in-progress
    at: 2026-11-28T04:35:06Z
    by: flai
  - to: review
    at: 2026-11-28T04:54:54Z
    by: agent-S-0046
  - to: done
    at: 2026-11-28T05:02:33Z
    by: alex
tags: [scripts, kluster, signet]
topics: [kluster, testing]
touches: [scripts/lib-kluster.sh, scripts/kluster-signet-forward.test.sh, scripts/test.sh, system-flow.yaml, scripts/README.md, design/issues/I-0043-signet-disconnect-kills-the-subshell-not-kubectl-so-a-kluster-script-s-signet.md, design/issues/summary.md, design/issues/I-0051-tower-stalls-on-post-identities-resolve-after-its-post-provisioning-restart-so.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1809
  priced_by: harness
  turns:
    - day: 2026-11-28
      ceremony: 5
      work: 224
  models:
    - model: claude-opus-5-5
      input: 504
      output: 49765
      cache_read: 51923667
      cache_write: 283212
      cost: 13.5963
  strategic:
    - kind: planner
      seconds: 111
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 106
          output: 11040
          cache_read: 3892947
          cache_write: 224636
          cost: 2.1529
    - kind: orchestrator
      seconds: 114
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 76
          output: 578
          cache_read: 2428176
          cache_write: 325535
          cost: 3.0194
cost_of_delay:
  inputs:
    time_lost_per_cycle: 4m
    by: flai
    at: 2026-11-27T23:23:53Z
  value: 10
  by: planner-S-0046
  at: 2026-11-27T23:54:16Z
forecast:
  duration: 52m
  delivery: 2026-12-01T19:44:00Z
  basis: "Its own forecast of 52m; 14th in the pull order with an in-progress limit of 4, behind S-0029, S-0032, S-0033, S-0034, S-0035, S-0036, S-0037, S-0040, S-0041, S-0042, S-0043, S-0044 and S-0045."
  by: flai
  at: 2026-11-28T03:26:06Z
finalized:
  by: alex
  at: 2026-11-28T04:09:43Z
---
# S-0046 signet_disconnect kills the subshell, not kubectl, so a kluster script's signet port-forward outlives it

## Goal

This story remediates [I-0043](../../../design/issues/I-0043-signet-disconnect-kills-the-subshell-not-kubectl-so-a-kluster-script-s-signet.md), "signet_disconnect kills the subshell, not kubectl, so a kluster script's signet port-forward outlives it". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0043 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0043 is closed with `flai issue close I-0043 --reason` saying what fixed it

## Tasks
- T-0205 signet_connect backgrounds kubectl itself, so signet_disconnect stops the port-forward and reaps it
- T-0206 A test with a fake kubectl reproduces I-0043: no port-forward outlives signet_disconnect
- T-0207 Close I-0043 saying the port-forward is now kubectl's own PID

## Notes

Cost of delay inputs set by flai from I-0043. time_lost_per_cycle 4m: 5m per occurrence × 1 occurrence ÷ 1.3 cycles of 168h (first reported 2026-11-18T13:07:24Z, 9.4 days before this story).

### Verification

Criterion 1 was verified without a cluster.

- `scripts/kluster-signet-forward.test.sh` runs `signet_connect` and `signet_disconnect` against a fake `kubectl`.
- Against main's `lib-kluster.sh` it fails: "kubectl's port-forward (PID …) is still running after signet_disconnect returned".
- On the branch it passes, and the close-out passed at c3a77f6d.

Namespace s-0046 was not deployed before review. `kluster_deploy` refused it because S-0032 and S-0037 already hold the two namespaces `kluster.agent_namespaces` allows. Neither criterion needs a running system. The review's deploy will run `kluster-signet.sh` and the teardown through the fixed `signet_connect` and `signet_disconnect`.

### Planning

Proposed fix, from I-0043's instance: `signet_connect` backgrounds `kubectl` itself rather than the `kc` function, so `$!` is kubectl's PID, and `signet_disconnect` kills and then `wait`s for it. The dry-run path keeps `kc`, which backgrounds nothing.

Touches. The story declared none, so `flai touches suggest S-0046 scripts/lib-kluster.sh` was run from the file the issue names.

| Touch | Source | Why |
|-------|--------|-----|
| `scripts/lib-kluster.sh` | design (I-0043) | `signet_connect` and `signet_disconnect` live there (T-0205) |
| `scripts/kluster-signet-forward.test.sh` | layout | the new test, next to `kluster-teardown.test.sh` (T-0206) |
| `scripts/test.sh` | layout | the `scripts` project runs each script test (T-0206) |
| `system-flow.yaml` | layout | the `scripts` tier's `paths` list each script test, as S-0028 added its own (T-0206) |
| `scripts/README.md` | layout | one row per script (T-0206) |
| `design/issues/I-0043-…md` | design | closed by criterion 2 (T-0207) |
| `design/issues/summary.md` | layout | flai rewrites it when an issue closes (T-0207) |

`scripts/kluster-teardown.sh` was suggested by co-change (2 of 5 commits, 40%) but left out. It and `scripts/kluster-signet.sh` only call `signet_disconnect` from their EXIT traps, which need no change. No folder touch, and no `after`: the story reads nothing another open story writes.

Forecast. `flai forecast` gave 52m (345 s per unit of size over 3 done remediation stories in the medium band, times size 9). It stands. A one-function fix and one fake-kubectl test is the size of S-0028's teardown fix and test.

Cost of delay. `flai cod` gave 10.00 USD a week, from flai's input of 4m lost per 168h cycle at 150 USD an hour. It stands. Each deploy and teardown leaks one process, and nothing fails yet.
- 2026-11-28T04:35:06Z: moved to in-progress: flai serve's checks of S-0046 against its kluster namespace ended failed, at the check golden-path, at commit c3a77f6de8e5

### Removals kept

- `system-flow.yaml`, kept by alex at 2026-11-28T05:02:33Z: the scripts tier's paths line is replaced by a superset: every path main lists plus scripts/kluster-signet-forward.test.sh
