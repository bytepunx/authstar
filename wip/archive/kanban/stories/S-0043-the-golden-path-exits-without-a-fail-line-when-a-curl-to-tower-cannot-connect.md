---
id: S-0043
type: story
nature: remediation
title: The golden path exits without a FAIL line when a curl to tower cannot connect, so its log stops mid-step
status: done
owner: bytepunx
created: 2026-11-21T17:33:04Z
updated: 2026-11-28T22:01:04Z
transitions:
  - to: ready
    at: 2026-11-28T04:10:08Z
    by: alex
  - to: in-progress
    at: 2026-11-28T04:35:13Z
    by: agent-S-0043
  - to: review
    at: 2026-11-28T04:43:26Z
    by: agent-S-0043
  - to: in-progress
    at: 2026-11-28T05:02:36Z
    by: flai
  - to: review
    at: 2026-11-28T05:41:07Z
    by: agent-S-0043
  - to: in-progress
    at: 2026-11-28T06:09:31Z
    by: flai
  - to: review
    at: 2026-11-28T06:23:07Z
    by: agent-S-0043
  - to: in-progress
    at: 2026-11-28T21:45:38Z
    by: flai
  - to: review
    at: 2026-11-28T21:46:48Z
    by: agent-S-0043
  - to: done
    at: 2026-11-28T22:01:04Z
    by: alex
tags: [integration, harness]
topics: [testing]
touches: [integration/scripts/lib.sh, integration/scripts/scenario-golden-path.sh, scripts/harness-config.test.mjs, scripts/README.md, integration/README.md, design/issues/I-0032-the-golden-path-exits-without-a-fail-line-when-a-curl-to-tower-cannot-connect.md, design/issues/summary.md, design/issues/I-0053-kluster-build-sh-does-not-retry-a-base-image-pull-that-fails-on-a-dns-lookup-no.md, design/issues/I-0056-keep-s-stripe-webhook-handler-never-answers-checkout-session-completed-right.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 3709
  priced_by: harness
  turns:
    - day: 2026-11-28
      ceremony: 8
      hand_edits: 3
      work: 214
  models:
    - model: claude-opus-5-5
      input: 510
      output: 68271
      cache_read: 55107159
      cache_write: 628259
      cost: 17.3366
  strategic:
    - kind: planner
      seconds: 56
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 33
          output: 6603
          cache_read: 1476627
          cache_write: 56988
          cost: 0.8611
    - kind: orchestrator
      seconds: 195
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 129
          output: 1019
          cache_read: 4065170
          cache_write: 549737
          cost: 5.0194
cost_of_delay:
  inputs:
    time_lost_per_cycle: 15m
    by: flai
    at: 2026-11-21T17:33:04Z
  value: 37.5
  by: planner-S-0043
  at: 2026-11-27T23:55:09Z
forecast:
  duration: 1h15m
  delivery: 2026-12-03T06:23:00Z
  basis: "Its own forecast of 1h15m; 1st in the pull order with an in-progress limit of 4, behind S-0032 and S-0037."
  by: flai
  at: 2026-11-28T04:31:02Z
finalized:
  by: alex
  at: 2026-11-28T04:09:43Z
---
# S-0043 The golden path exits without a FAIL line when a curl to tower cannot connect, so its log stops mid-step

## Goal

This story remediates [I-0032](../../../design/issues/I-0032-the-golden-path-exits-without-a-fail-line-when-a-curl-to-tower-cannot-connect.md), "The golden path exits without a FAIL line when a curl to tower cannot connect, so its log stops mid-step". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0032 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0032 is closed with `flai issue close I-0032 --reason` saying what fixed it

## Tasks
- T-0208 The golden path logs a FAIL line naming the step and exit code of any command that stops it
- T-0210 The harness tier reproduces I-0032: a curl that cannot connect inside a step ends in a FAIL line
- T-0211 Document the golden path's failure line and close I-0032

## Notes

Cost of delay inputs set by flai from I-0032. time_lost_per_cycle 15m: 15m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-14T11:48:43Z, 7.2 days before this story).

### Planning

Proposed fix, from I-0032's instance: an `ERR` trap in `integration/scripts/lib.sh`, which `scenario-golden-path.sh` installs, logs `FAIL: <step>: <command> exited <code> (line <n>)` for any command the scenario does not guard, then exits. A `step` helper records the current step's name. This covers every unguarded command, the Dex login's `curl`s and the `kubectl exec` calls too, not only the calls to tower. It is preferred over `|| true` on each `curl`, which would cover only the calls edited. A cluster-free case in the harness tier reproduces the issue.

Touches, all files, no folder:

| Path | Source | Why |
|------|--------|-----|
| `integration/scripts/scenario-golden-path.sh` | design | I-0032 names it; installs the trap and names each step (T-0208) |
| `integration/scripts/lib.sh` | layout | the scenario's shared helpers; `step` and `trap_step_failure` go here (T-0208) |
| `scripts/harness-config.test.mjs` | layout | the harness tier, which `integration/scripts/**` selects; the reproducing case goes here, so `scripts/test.sh` and the manifest's tiers stay as they are (T-0210) |
| `scripts/README.md` | layout | that test's row (T-0210) |
| `integration/README.md` | co-change | 5 of the 12 commits that changed the scenario changed it; its "Golden-path scenario" section describes the failure line (T-0211) |
| `design/issues/I-0032-…md`, `design/issues/summary.md` | design | criterion 2's `flai issue close` writes them (T-0211) |

`flai touches suggest` also listed `integration/scripts/deploy-local.sh` (2 of 12 commits). It is left out because the fix does not change how a local deploy runs.

The story has no `after`. S-0007, S-0010, and T-0066 touch `scenario-golden-path.sh` and `integration/README.md` too; a trial merge judges that overlap.

Forecast: 1h15m, against `flai forecast`'s 52m (345 s per unit of size over 3 medium remediation stories, times size 9). The 23m added covers a kluster deploy and checks run on `s-0043`, to show the scenario still passes with the trap in place. Delivery is moved by the same amount, to 2026-11-28T18:40Z.

Cost of delay: 37.50 USD a week, as `flai cod` works it out from the operator's input of 15m lost per 168h cycle at 150 USD an hour. It stands as computed.

### Verification

No live kluster run before review. `kluster_deploy` refused s-0043 a namespace because S-0032, S-0046, and S-0048 hold the agent namespaces, and review frees none (D-0072). Criterion 1 was verified without a cluster. `scripts/harness-config.test.mjs` runs step 1's curl to tower against a closed loopback port. It ends in one `FAIL: 1/6: tenant provisioning ...: ... exited 7 (line n)` line. Against main's `lib.sh`, the same step exits 7 with no FAIL line, which is I-0032 as reported. The review's deploy and checks run will show that a passing golden path is unchanged with the trap in place.
- 2026-11-28T05:02:36Z: moved to in-progress: flai serve's kluster deploy of S-0043 failed at the build-portcullis step, at commit 997fddc77c09

The build-portcullis failure (TH-0110) was outside S-0043. The host's Docker could not resolve `gcr.io` for a moment, and `kluster-build.sh` does not retry a DNS failure (I-0053). A deploy at d353119 then passed, and its checks run passed: `golden-path (scenario-golden-path.sh): ok`. So the golden path runs clean on a live namespace with the trap in place. The head has since moved only by a clean rebase onto S-0056, which changes no file S-0043 changes.
- 2026-11-28T06:09:31Z: moved to in-progress: flai serve's checks of S-0043 against its kluster namespace ended failed, at the check golden-path, at commit f41842e494a2

The failed checks at f41842e (TH-0111) were outside S-0043. One check failed, step 4c's `checkout.session.completed through portcullis (HTTP 502)`: keep never answered that webhook 14s after its signet-coordinated restart, though its write landed (I-0056). The trap never fired. A deploy and checks run at 1113dda then passed, `golden-path (scenario-golden-path.sh): ok`, and flai serve resolved TH-0111.
- 2026-11-28T21:45:38Z: moved to in-progress: rebase and resolve job S-0043-20261128T214538Z: the rebase of story/S-0043 onto main stopped on conflicts in scripts/harness-config.test.mjs, which flai aborted, so the branch is as it was; its agent settles it in the worktree and syncs it with flai stream sync S-0043
