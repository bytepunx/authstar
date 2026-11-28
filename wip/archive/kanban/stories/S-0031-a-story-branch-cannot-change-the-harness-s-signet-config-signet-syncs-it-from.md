---
id: S-0031
type: story
nature: remediation
title: "A story branch cannot change the harness's signet config: signet syncs it from bytepunx/authstar-integration's main, not the monorepo"
status: done
owner: bytepunx
created: 2026-11-14T09:55:08Z
updated: 2026-11-27T23:51:11Z
transitions:
  - to: ready
    at: 2026-11-18T12:54:45Z
    by: alex
  - to: in-progress
    at: 2026-11-18T12:57:04Z
    by: agent-S-0031
  - to: review
    at: 2026-11-18T13:10:55Z
    by: agent-S-0031
  - to: in-progress
    at: 2026-11-18T13:17:38Z
    by: flai
  - to: review
    at: 2026-11-18T13:31:10Z
    by: agent-S-0031
  - to: in-progress
    at: 2026-11-21T17:46:06Z
    by: flai
  - to: review
    at: 2026-11-21T17:49:27Z
    by: agent-S-0031
  - to: in-progress
    at: 2026-11-27T23:28:15Z
    by: flai
  - to: review
    at: 2026-11-27T23:31:47Z
    by: agent-S-0031
  - to: done
    at: 2026-11-27T23:51:11Z
    by: alex
tags: []
topics: [integration, signet, kluster, testing]
touches: [integration/scripts/provision.sh, integration/scripts/lib.sh, integration/scripts/lib-secrets.sh, scripts/kluster-signet-push.mjs, scripts/harness-config.test.mjs, scripts/test.sh, scripts/README.md, integration/README.md, design/system/overview.md, design/issues/I-0014-a-story-branch-cannot-change-the-harness-s-signet-config-signet-syncs-it-from.md, design/issues/summary.md, system-flow.yaml, design/issues/I-0042-integration-sops-yaml-and-integration-secrets-authstar-are-committed-but.md, design/issues/I-0046-tower-crashes-on-an-unhandled-pg-error-event-when-the-shared-postgres-drops-its.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 2067
  priced_by: harness
  turns:
    - day: 2026-11-18
      ceremony: 2
      work: 127
    - day: 2026-11-21
      ceremony: 1
      work: 17
    - day: 2026-11-27
      ceremony: 1
      work: 18
  models:
    - model: claude-opus-5-5
      input: 456
      output: 94449
      cache_read: 57932470
      cache_write: 1198006
      cost: 22.7336
  strategic:
    - kind: planner
      seconds: 31
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 21
          output: 4885
          cache_read: 1224122
          cache_write: 38407
          cost: 0.6715
    - kind: orchestrator
      seconds: 197
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 139
          output: 1039
          cache_read: 4437836
          cache_write: 676384
          cost: 5.6657
cost_of_delay:
  inputs:
    time_lost_per_cycle: 1h16m
    by: flai
    at: 2026-11-14T09:55:08Z
  value: 190
  by: planner-S-0031
  at: 2026-11-14T10:09:26Z
forecast:
  duration: 1h30m
  delivery: 2026-12-04T12:40:00Z
  basis: "Its own forecast of 1h30m; 10th in the pull order with an in-progress limit of 4, behind S-0014, S-0022, S-0012, S-0007, S-0008, S-0010, S-0026, S-0027, S-0028, S-0029 and S-0030."
  by: flai
  at: 2026-11-18T12:44:30Z
finalized:
  by: bytepunx
  at: 2026-11-14T10:15:41Z
---
# S-0031 A story branch cannot change the harness's signet config: signet syncs it from bytepunx/authstar-integration's main, not the monorepo

## Goal

This story remediates [I-0014](../../../design/issues/I-0014-a-story-branch-cannot-change-the-harness-s-signet-config-signet-syncs-it-from.md), "A story branch cannot change the harness's signet config: signet syncs it from bytepunx/authstar-integration's main, not the monorepo". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0014 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0014 is closed with `flai issue close I-0014 --reason` saying what fixed it

## Tasks
- T-0155 provision.sh seeds the harness's signet bundles from the checkout instead of registering bytepunx/authstar-integration
- T-0160 A test proves a checkout's harness config change reaches its signet bundle and that no harness script registers a git repository
- T-0165 integration/README.md and the system overview say the harness's signet config comes from the checkout, not a registered repository
- T-0168 Close I-0014 saying provision.sh now pushes the harness's bundles from the checkout
- T-0189 scripts/test.sh keeps main's scripts tier lines as they are and adds the harness name beside them
- T-0191 I-0042 and I-0046 name the draft stories that remediate them

## Notes

Cost of delay inputs set by flai from I-0014. time_lost_per_cycle 1h16m: 38m per occurrence × 2 occurrences ÷ 1 cycle of 168h (first reported 2026-11-09T07:16:18Z, 5.1 days before this story; under one cycle counts as one).

### Planning

Proposed fix, from I-0014's two instances and what S-0019 and S-0025 built since (D-0034, D-0036). The story namespaces flai deploys already take config from the checkout: `scripts/kluster-signet.sh` runs `scripts/kluster-signet-push.mjs`, which reads `integration/config/authstar/*.yaml` from the working tree and pushes each bundle through `SyncBundle`. What still points at the old repository is the harness's own flow, `integration/scripts/provision.sh`. Its steps 6 and 7 add a GitHub deploy key to `bytepunx/authstar-integration`, commit and push `secrets/`, `config/`, and `.sops.yaml`, and register that repository with `signet repo add --branch main`. So the fix drops those steps from `provision.sh` and seeds the eight bundles from the checkout through `SyncBundle`, reusing `kluster-signet-push.mjs` (T-0155). A test runs the push in `KLUSTER_DRY_RUN=1` on a checkout whose `portcullis.yaml` differs from main's and fails unless the change reaches the bundle. A second assertion fails if any harness script still registers a git repository with signet (T-0160). Archiving `bytepunx/authstar-integration` stays the operator's action (D-0001, D-0006). The plan's thread asks the operator to confirm this before the story is finalized.

Touches, all files, none a folder:

| Touch | Source | Why |
|-------|--------|-----|
| `integration/scripts/provision.sh` | design (I-0014, D-0034) | Registers `bytepunx/authstar-integration` as signet's repo; the fix removes that |
| `integration/scripts/lib.sh` | layout | Shared constants `provision.sh` sources; the repo-layout comment at line 20 changes |
| `integration/scripts/lib-secrets.sh` | layout | Its header and the line-141 comment describe the repo-sync flow |
| `scripts/kluster-signet-push.mjs` | design (D-0036) | The checkout-to-`SyncBundle` path `provision.sh` reuses; may need the default namespace's values without a deploy's state |
| `scripts/harness-config.test.mjs` | design | New regression test for criterion 1 |
| `scripts/test.sh` | layout | The behavior tier, which runs the new test |
| `scripts/README.md` | layout | Lists every script; gains the test's row |
| `integration/README.md` | design | Says "this git repository is the thing you register with signet" and documents steps 6 and 7 |
| `design/system/overview.md` | design | The living design says where the harness's signet config comes from |
| `design/issues/I-0014-…` | declared by criterion 2 | Closed by `flai issue close` |
| `design/issues/summary.md` | co-change | flai regenerates it when an issue closes |

`flai touches suggest` listed nothing at first, since the story declared no touches. Every touch above comes from the goal, the criteria, the issue, the digest entries it cites, and the code layout. Run again on these touches, it listed the eight `integration/config/authstar` files and the manifests. They are left out: they co-changed in bulk imports, and the test changes a temporary copy of the config, never the files themselves.

Forecast: 1h30m, delivery 2026-11-16T23:29:00Z. `flai forecast` gave 18m: 79 s per unit of size over 5 done remediation stories, times size 13. That is raised, because the story has four task cycles and a close-out that runs every project's suite (I-0010), which took about 7m on S-0006. The delivery is flai's, from the story's 15th place in the pull order.

Cost of delay value: 190 USD a week, as `flai cod` works it out from the inputs flai set from I-0014 (1h16m lost per 168h cycle at 150 USD an hour). It stands. The story namespaces already avoid the cause, so the time lost per cycle may now be lower than the input says, but that input is the operator's to change.

No `after`: the story reads `kluster-signet-push.mjs` and D-0036's push path, which S-0019 and S-0025 wrote and which are on main already.
- 2026-11-18T13:17:38Z: moved to in-progress: flai serve's checks of S-0031 against its kluster namespace ended failed, at the check golden-path, at commit 7cd8c5203574
- 2026-11-21T17:46:06Z: moved to in-progress: rebase and resolve job S-0031-20261121T174332Z: story/S-0031's close-out after its clean rebase onto main failed at no step its verify report names; its output is in /home/alex/git/bytepunx/authstar/.flai-cache/verify/jobs/S-0031.log; its agent fixes it, closes out again, and moves it to review
- 2026-11-27T23:28:15Z: moved to in-progress: rebase and resolve job S-0031-20261127T232815Z: the rebase of story/S-0031 onto main stopped on conflicts in scripts/README.md, scripts/test.sh, which flai aborted, so the branch is as it was; its agent settles it in the worktree and syncs it with flai stream sync S-0031
