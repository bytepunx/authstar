---
id: S-0028
type: story
nature: improvement
title: A passing kluster teardown deletes its own log, so what it removed cannot be read afterwards
status: done
owner: bytepunx
created: 2026-11-14T08:26:33Z
updated: 2026-11-27T23:23:53Z
transitions:
  - to: ready
    at: 2026-11-18T12:54:45Z
    by: alex
  - to: in-progress
    at: 2026-11-18T13:01:16Z
    by: agent-S-0028
  - to: review
    at: 2026-11-18T13:17:08Z
    by: agent-S-0028
  - to: in-progress
    at: 2026-11-18T13:22:22Z
    by: flai
  - to: review
    at: 2026-11-18T13:25:36Z
    by: agent-S-0028
  - to: in-progress
    at: 2026-11-21T17:45:21Z
    by: flai
  - to: review
    at: 2026-11-21T17:50:53Z
    by: agent-S-0028
  - to: done
    at: 2026-11-27T23:23:53Z
    by: bytepunx
tags: [kluster, scripts]
topics: [kluster, integration, testing]
touches: [scripts/kluster-teardown.sh, scripts/lib-kluster.sh, scripts/kluster-teardown.test.sh, scripts/test.sh, scripts/README.md, integration/README.md, design/issues/I-0024-a-passing-kluster-teardown-deletes-its-own-log-so-what-it-removed-cannot-be.md, design/issues/summary.md, system-flow.yaml, design/issues/I-0043-signet-disconnect-kills-the-subshell-not-kubectl-so-a-kluster-script-s-signet.md, design/issues/I-0045-a-flai-serve-self-upgrade-restarts-it-mid-checks-and-the-cancelled-run-sends-a.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 1498
  priced_by: harness
  turns:
    - day: 2026-11-18
      ceremony: 4
      hand_edits: 1
      work: 84
    - day: 2026-11-21
      ceremony: 3
      work: 22
  models:
    - model: claude-opus-5-5
      input: 302
      output: 64343
      cache_read: 30513828
      cache_write: 616846
      cost: 12.146
  strategic:
    - kind: planner
      seconds: 19
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 14
          output: 2957
          cache_read: 712053
          cache_write: 24998
          cost: 0.4007
    - kind: orchestrator
      seconds: 108
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 63
          output: 499
          cache_read: 2011031
          cache_write: 365773
          cost: 2.6445
cost_of_delay:
  inputs:
    time_lost_per_cycle: 15m
    by: flai
    at: 2026-11-14T08:26:33Z
  value: 37.5
  by: planner-S-0028
  at: 2026-11-14T10:09:28Z
forecast:
  duration: 1h30m
  delivery: 2026-12-03T14:42:00Z
  basis: "Its own forecast of 1h30m; 7th in the pull order with an in-progress limit of 4, behind S-0014, S-0022, S-0012, S-0007, S-0008, S-0010, S-0026 and S-0027."
  by: flai
  at: 2026-11-18T12:44:30Z
finalized:
  by: bytepunx
  at: 2026-11-14T10:15:29Z
---
# S-0028 A passing kluster teardown deletes its own log, so what it removed cannot be read afterwards

## Goal

This story remediates [I-0024](../../../design/issues/I-0024-a-passing-kluster-teardown-deletes-its-own-log-so-what-it-removed-cannot-be.md), "A passing kluster teardown deletes its own log, so what it removed cannot be read afterwards". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0024 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0024 is closed with `flai issue close I-0024 --reason` saying what fixed it

## Tasks
- T-0158 kluster-teardown.sh keeps a report of what it removed in the main checkout, where flai does not delete it
- T-0162 scripts/kluster-teardown.test.sh reproduces I-0024 in a dry run, and scripts/test.sh runs it
- T-0164 scripts/README.md and integration/README.md say where a teardown's report is kept and how to read it
- T-0167 A live teardown of s-0028 leaves its report readable after flai removes the log, and I-0024 is closed

## Notes

Cost of delay inputs set by flai from I-0024. time_lost_per_cycle 15m: 15m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-13T21:52:05Z, 0.4 days before this story; under one cycle counts as one).

### Planning

Proposed fix. Removing the log is flai's documented behaviour: `flai kluster teardown --help` says the record, the state folder, and the logs are removed once a teardown passes. This repository cannot change flai. So `scripts/kluster-teardown.sh` keeps its own report of what each step found and removed, in the main checkout's `.flai-cache/kluster/teardowns/`, which flai does not remove. It writes to the main checkout because the teardown runs in the story's worktree, which acceptance removes. The job record's wrong steps, which I-0024 also names, are flai's to fix and are left out.

Touches, each a file:

| Touch | Source | Why |
|-------|--------|-----|
| `scripts/kluster-teardown.sh` | design | The teardown that writes the report (T-0158). `flai touches suggest` named no co-change partner from it or `lib-kluster.sh`: 5 of 569 commits changed them. |
| `scripts/lib-kluster.sh` | layout | The helpers that find the main checkout and open the report (T-0158) |
| `scripts/kluster-teardown.test.sh` | layout | New: the dry-run test that reproduces I-0024 (T-0162) |
| `scripts/test.sh` | layout | The one test tier, as the manifest has no tests block, so it runs the new test (T-0162) |
| `scripts/README.md` | design | Documents the teardown script (T-0164) |
| `integration/README.md` | design | Documents the teardown and the kluster commands (T-0164) |
| `design/issues/I-0024-…` | design | Closed by criterion 2 (T-0167) |
| `design/issues/summary.md` | co-change | flai regenerates it when the issue closes (T-0167) |

No folder touch and no `after`: the story reads nothing another open story writes.

Forecast: 1h30m, raised from flai's 21m (126 s per unit of size times 10). S-0025, the last kluster story with a live deploy and teardown, took 1h4m of agent work. This one adds a new script test as well. Delivery 2026-11-17T00:20Z is flai's 2026-11-16T23:11Z, 12th in the pull order, moved later by the 1h9m added.

Cost of delay: 37.50 USD a week, as `flai cod` gives from the 15m `time_lost_per_cycle` input at 150 USD an hour. It stands: one occurrence, and a workaround exists (copy the log while the teardown runs).

### Not verified against a running system

T-0167's live deploy and teardown of s-0028 did not run. `kluster_deploy` was refused because S-0027 and S-0030 held both agent namespaces, and review frees none. Criterion 1 rests on `scripts/kluster-teardown.test.sh`, a dry run that removes the state and logs as flai does and reads the report afterwards. The review's deploy and the acceptance teardown give the live report: the newest `s-0028-*.log` under the main checkout's `.flai-cache/kluster/teardowns/`.
- 2026-11-18T13:22:22Z: moved to in-progress: flai serve's checks of S-0028 against its kluster namespace ended cancelled, at the check golden-path, at commit 210eef6d0788
- 2026-11-21T17:45:21Z: moved to in-progress: rebase and resolve job S-0028-20261121T174521Z: the rebase of story/S-0028 onto main stopped on conflicts in scripts/test.sh, system-flow.yaml, which flai aborted, so the branch is as it was; its agent settles it in the worktree and syncs it with flai stream sync S-0028

### Removals kept

- `system-flow.yaml`, kept by bytepunx at 2026-11-27T23:23:53Z: The change extends what was in main
