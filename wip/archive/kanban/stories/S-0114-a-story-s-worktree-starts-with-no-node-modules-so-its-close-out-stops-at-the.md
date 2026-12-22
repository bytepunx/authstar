---
id: S-0114
type: story
nature: improvement
title: A story's worktree starts with no node_modules, so its close-out stops at the first npm tier until make install is run there
status: done
owner: bytepunx
created: 2026-12-09T19:27:57Z
updated: 2026-12-22T12:57:31Z
transitions:
  - to: ready
    at: 2026-12-18T21:05:20Z
    by: orchestrator
  - to: in-progress
    at: 2026-12-18T21:14:34Z
    by: agent-S-0114
  - to: review
    at: 2026-12-18T21:41:55Z
    by: agent-S-0114
  - to: in-progress
    at: 2026-12-19T07:29:53Z
    by: flai
  - to: ready
    at: 2026-12-22T03:22:44Z
    by: assistant-c-20261222T032132Z-b68155
  - to: in-progress
    at: 2026-12-22T12:19:44Z
    by: agent-S-0114
  - to: review
    at: 2026-12-22T12:40:43Z
    by: agent-S-0114
  - to: validate
    at: 2026-12-22T12:52:43Z
    by: flai
  - to: done
    at: 2026-12-22T12:57:31Z
    by: bytepunx
blocked:
  - from: 2026-12-19T07:31:15Z
    until: 2026-12-22T03:22:44Z
    reason: awaiting the operator on TH-0284
tags: []
topics: [testing, tooling]
touches: [scripts/lib-projects.sh, scripts/install.sh, scripts/test.sh, scripts/integration.sh, scripts/ensure-node-modules.test.sh, system-flow.yaml, scripts/README.md, docs/contributors/index.md, design/tech/npm.md, design/issues/I-0099-a-story-s-worktree-starts-with-no-node-modules-so-its-close-out-stops-at-the.md, design/issues/summary.md, design/issues/I-0117-lookout-s-rabbitmq-integration-spec-fails-in-its-setup-under-host-load-then.md, design/issues/I-0119-a-replace-all-template-upgrade-checked-out-in-the-main-checkout-as-template.md, design/issues/I-0116-portcullis-s-authstar-config-test-a-change-made-while-the-watch-was-closed-logs.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 3013
  priced_by: harness
  turns:
    - day: 2026-12-18
      ceremony: 2
      work: 42
    - day: 2026-12-19
      ceremony: 1
      work: 9
    - day: 2026-12-22
      work: 37
  models:
    - model: claude-opus-5-5
      input: 198
      output: 38807
      cache_read: 16956913
      cache_write: 580371
      cost: 8.8113
  strategic:
    - kind: planner
      seconds: 12
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 9
          output: 1716
          cache_read: 395165
          cache_write: 10222
          cost: 0.2311
    - kind: orchestrator
      seconds: 122
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 50
          output: 421
          cache_read: 1600671
          cache_write: 387326
          cost: 2.1623
cost_of_delay:
  inputs:
    time_lost_per_cycle: 12m
    by: flai
    at: 2026-12-09T19:27:57Z
  value: 30
  by: planner-S-0114
  at: 2026-12-10T20:39:57Z
forecast:
  duration: 50m
  delivery: 2026-12-22T19:26:00Z
  basis: "Its own forecast of 50m; 2nd in the pull order with an in-progress limit of 2, behind S-0110."
  by: flai
  at: 2026-12-22T11:16:10Z
finalized:
  by: orchestrator
  at: 2026-12-18T21:04:32Z
---
# S-0114 A story's worktree starts with no node_modules, so its close-out stops at the first npm tier until make install is run there

## Goal

This story remediates [I-0099](../../../design/issues/I-0099-a-story-s-worktree-starts-with-no-node-modules-so-its-close-out-stops-at-the.md), "A story's worktree starts with no node_modules, so its close-out stops at the first npm tier until make install is run there". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0099 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0099 is closed with `flai issue close I-0099 --reason` saying what fixed it

## Tasks
- T-0465 lib-projects.sh holds one per-project npm install step, which install.sh calls and which installs again when the lockfile changed
- T-0466 test.sh and integration.sh install a project with no node_modules instead of exiting 2
- T-0467 A scripts test reproduces I-0099: a project with a lockfile and no node_modules is installed once, and again only when its lockfile changes
- T-0469 The contributors guide, scripts README, and npm tech note say a test tier installs a project's dependencies itself
- T-0470 I-0099 is closed, naming the tier install that fixed it and the test that reproduces it

## Notes

Cost of delay inputs set by flai from I-0099. time_lost_per_cycle 12m: 12m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-09T16:16:52Z, 0.1 days before this story; under one cycle counts as one).

### Planning

Proposed fix, from I-0099's instance (S-0113) and the eleven stories D-0044 records meeting the same stop: the test tiers install what they need instead of refusing. I-0099 offers three places: the worktree's opening, the close-out, or `scripts/test.sh`. The first is flai's `flai story start`, outside this repository. The close-out would install every project whatever the change selects, about 3 minutes each time. So the tier scripts do it, one project at a time:

- `scripts/lib-projects.sh` gains one per-project install step, the one `scripts/install.sh` runs today: `npm ci`, `scripts/check-install-scripts.sh`, and Playwright's chromium for the projects in `PLAYWRIGHT_PROJECTS`. `scripts/install.sh` calls it for each project, so `make install` and the tiers install the same way.
- `scripts/test.sh` and `scripts/integration.sh` call it for a project with no `node_modules`, where today they exit 2 with "run make install".
- An install also records the lockfile it installed from, so a later run that finds `package-lock.json` changed, as S-0064 met after a sync brought a dependency bump (D-0044), installs again. A `node_modules` with no record, such as CI's own `npm ci`, is trusted as it is.
- A scripts test, `scripts/ensure-node-modules.test.sh`, reproduces the cause with a stub `npm` on `PATH` and a project folder with a lockfile and no `node_modules`: before the fix the step refuses, after it the stub's `ci` runs once, and not again until the lockfile changes.

Touches, and where each came from:

- `scripts/lib-projects.sh`, `scripts/install.sh`, `scripts/test.sh`, `scripts/integration.sh`: design, the scripts I-0099 and D-0044 name, where the "has no node_modules; run make install" stops are.
- `scripts/ensure-node-modules.test.sh`: design, the reproducing test criterion 1 asks for; a new file.
- `system-flow.yaml`: layout; the `scripts` tier's `paths` list each script test it runs.
- `scripts/README.md`, `docs/contributors/index.md`, `design/tech/npm.md`: co-change by layout; each says a project needs `make install` before its tier runs.
- `design/issues/I-0099-a-story-s-worktree-starts-with-no-node-modules-so-its-close-out-stops-at-the.md`, `design/issues/summary.md`: criterion 2; `flai issue close` writes both.

`flai touches suggest` listed nothing the story declared at first; with these touches its co-change list tops out at 6% (`design/issues/I-0010-…`, `integration/README.md`), none of which this change needs, so none was added. `.github/workflows/ci.yml` runs its own `npm ci` and is left as it is. No folder touch. No `after`: the story reads no other open story's output. S-0108 also touches `scripts/test.sh`, `scripts/README.md`, and `system-flow.yaml`; a trial merge judges that, so it is not an `after`.

Figures:

- Cost of delay 30.00 USD a week, as `flai cod` worked it out from flai's input of 12m lost per 168h cycle at 150 USD an hour. It stands. D-0044 counts eleven stories that met the stop since 2026-11-14, about three a week, but only three of them (S-0030, S-0093, S-0113) lost a close-out to it, about 12m each; the rest ran one `npm ci` by hand, a minute or two. That is about 15m a week, close to the input.
- Forecast 50m, delivery 2026-12-11T02:42:00Z. `flai forecast` gave 25m (115 s per size unit over 15 done improvement stories, size 13). Doubled because changing `scripts/test.sh` and `scripts/lib-projects.sh` selects every test tier: the close-out installs all nine npm projects and runs every suite, both cargo crates, and the five testcontainers integration tiers. S-0027, which changed `scripts/test.sh` too, took 38m of agent work. Delivery is flai's 02:17Z moved by the 25m added.
- 2026-12-19T07:29:53Z: moved to in-progress: rebase and resolve job S-0114-20261219T072952Z: the rebase of story/S-0114 onto template-upgrade stopped on conflicts in scripts/integration.sh, scripts/test.sh, which flai aborted, so the branch is as it was; its agent settles it in the worktree and syncs it with flai stream sync S-0114
- 2026-12-22T03:22:44Z: moved to ready: Parked to bring in-progress within its limit of 2 and end its overlap with S-0137 so the template upgrade's strict check passes; resumes once S-0137 leaves in-progress.
- 2026-12-22T12:52:43Z: moved to validate: approved by bytepunx at 2026-12-22T12:52:35Z; flai serve pulled it into the validating lane validate, first in approval order among the eligible, the lane then holding 1 of its limit of 1 (ADR-0394)
