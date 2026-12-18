---
id: S-0141
type: story
nature: improvement
title: Acceptance's rebase job does not settle two stories' sibling entries added at the end of a JSON object or a markdown section, so a story is sent back for an additive conflict
status: done
owner: bytepunx
created: 2026-12-18T17:23:28Z
updated: 2026-12-18T21:14:27Z
transitions:
  - to: ready
    at: 2026-12-18T17:30:58Z
    by: orchestrator
  - to: in-progress
    at: 2026-12-18T19:36:47Z
    by: agent-S-0141
  - to: review
    at: 2026-12-18T20:19:54Z
    by: agent-S-0141
  - to: in-progress
    at: 2026-12-18T20:29:28Z
    by: flai
  - to: review
    at: 2026-12-18T20:33:36Z
    by: agent-S-0141
  - to: in-progress
    at: 2026-12-18T21:00:02Z
    by: flai
  - to: review
    at: 2026-12-18T21:01:46Z
    by: agent-S-0141
  - to: done
    at: 2026-12-18T21:14:27Z
    by: bytepunx
tags: [scripts, git]
topics: [git, workflow, testing]
touches: [".gitattributes", scripts/merge-json.mjs, scripts/merge-json.test.sh, scripts/merge-sibling-additions.sh, scripts/merge-sibling-additions.test.sh, scripts/install-merge-drivers.sh, scripts/merge-drivers.test.sh, scripts/install.sh, scripts/test.sh, scripts/README.md, system-flow.yaml, docs/contributors/index.md, design/issues/I-0113-acceptance-s-rebase-job-does-not-settle-two-stories-sibling-entries-added-at.md, design/issues/summary.md, design/issues/I-0108-flai-guard-refuses-a-task-sub-agent-s-sh-run-of-a-script-under-its-own-task.md, design/issues/I-0099-a-story-s-worktree-starts-with-no-node-modules-so-its-close-out-stops-at-the.md, design/issues/I-0109-flai-accept-fast-forwarded-main-to-a-story-s-branch-and-removed-its-worktree.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 2954
  priced_by: harness
  turns:
    - day: 2026-12-18
      ceremony: 3
      hand_edits: 2
      work: 87
  subagents:
    - type: fork
      runs: 2
      calls: 24
      cost: 1.2642
      last: 2026-12-18T19:38:18Z
  models:
    - model: claude-opus-5-5
      input: 258
      output: 75971
      cache_read: 21051187
      cache_write: 290414
      cost: 7.903
  strategic:
    - kind: planner
      seconds: 300
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 56
          output: 25649
          cache_read: 2873764
          cache_write: 140495
          cost: 2.2119
    - kind: orchestrator
      seconds: 205
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 69
          output: 645
          cache_read: 2272869
          cache_write: 459572
          cost: 2.9771
cost_of_delay:
  inputs:
    time_lost_per_cycle: 15m
    by: flai
    at: 2026-12-18T17:23:28Z
  value: 37.5
  by: planner-S-0141
  at: 2026-12-18T17:28:35Z
forecast:
  duration: 1h
  delivery: 2026-12-19T07:32:00Z
  basis: "Its own forecast of 1h; 2nd in the pull order with an in-progress limit of 2, behind S-0140."
  by: flai
  at: 2026-12-18T19:36:41Z
finalized:
  by: orchestrator
  at: 2026-12-18T17:30:26Z
---
# S-0141 Acceptance's rebase job does not settle two stories' sibling entries added at the end of a JSON object or a markdown section, so a story is sent back for an additive conflict

## Goal

This story remediates [I-0113](../../../design/issues/I-0113-acceptance-s-rebase-job-does-not-settle-two-stories-sibling-entries-added-at.md), "Acceptance's rebase job does not settle two stories' sibling entries added at the end of a JSON object or a markdown section, so a story is sent back for an additive conflict". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0113 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0113 is closed with `flai issue close I-0113 --reason` saying what fixed it

## Tasks
- T-0590 A JSON merge driver keeps both sides' sibling keys added to one object and stops on a key both sides change
- T-0591 A text merge driver keeps both sides of a conflict where each only added lines at one place, and stops on any other
- T-0592 .gitattributes names the two merge drivers for the files client stories add to side by side, make install configures them, and a rebase test reproduces I-0113
- T-0593 I-0113 is closed, naming the merge drivers that settle two stories' sibling additions

## Notes

Cost of delay inputs set by flai from I-0113. time_lost_per_cycle 15m: 15m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-18T00:29:44Z, 0.7 days before this story; under one cycle counts as one).

### Planning

Proposed solution, from I-0113's one instance (S-0131 and S-0132, TH-0275): flai's acceptance rebase is flai's code, not this repository's, so the fix here is git's own mechanism, which this repository already uses for `CHANGELOG.md merge=union`. Two merge drivers settle only the conflicts the instance shows, sibling additions, and leave every other conflict as git does:

- `authstar-json`, a three-way JSON merge, for `clients/release-please-config.json` and `clients/.release-please-manifest.json`. A text merge cannot settle these, because each side also adds a comma to the line before;
- `authstar-sibling`, a text driver that keeps both sides of a conflict hunk only when its base part is empty, for the shared documents E-0008's client stories add to.

`make install` sets both in the repository's git config, which every worktree and flai's host-side rebase share. A clone without them merges as before. S-0133 to S-0137 each add a package, a section, and a row at the same places, so they would hit the same conflict again.

Tasks and layers:

| Layer | Tasks | Why |
|-------|-------|-----|
| 1 | T-0590, T-0591 | The two drivers and their unit tests; no path in common |
| 2 | T-0592 | Wires both drivers into `.gitattributes` and `make install`, and replays I-0113 through a rebase; after both |
| 3 | T-0593 | Closes I-0113, citing T-0592's test |

Touches, and where each came from (none was declared before this plan):

| Touch | Source |
|-------|--------|
| `.gitattributes` | layout: where git takes merge drivers; it already holds `CHANGELOG.md merge=union` |
| `scripts/merge-json.mjs`, `scripts/merge-json.test.sh`, `scripts/merge-sibling-additions.sh`, `scripts/merge-sibling-additions.test.sh`, `scripts/install-merge-drivers.sh`, `scripts/merge-drivers.test.sh` | layout: new scripts with their `*.test.sh`, as `scripts/` holds them; criterion 1 |
| `scripts/install.sh` | layout: what `make install` runs |
| `scripts/test.sh`, `system-flow.yaml` | layout: the `scripts` project in `scripts/test.sh` runs each test by name, and the `scripts` tier's `paths` list them |
| `scripts/README.md`, `docs/contributors/index.md` | layout: they describe the scripts and `make install` |
| `design/issues/I-0113-…md`, `design/issues/summary.md` | criterion 2: `flai issue close` writes both |

`flai touches suggest` listed issue files, `integration/README.md`, `.github/workflows/ci.yml`, and design and convention files, none above 5% co-change. This story changes none of them: CI runs `scripts/test.sh`, which gains the tests. The story removes or renames nothing, so no `--refs` run applies. No folder touch, and no `after`: the story reads no other open story's output.

Figures:

- Forecast: `flai forecast` gave 31m, 116 s per unit of size over 18 done large improvement stories, times size 16. Raised to 1h. The text driver has to parse diff3 hunks and keep the markdown lint clean. The JSON driver has to keep key order and the files' format. The rebase test builds a temporary repository. Changing `scripts/test.sh` makes the close-out run every unit tier. The delivery is flai's play-out with the 29 minutes added.
- Cost of delay: 37.50 USD a week, from `flai cod` on flai's input of 15m lost per 168h cycle at 150 USD an hour. Kept. It counts one occurrence, so it understates the five client stories still to come. Raising it is the operator's call on the inputs.
- 2026-12-18T20:29:28Z: moved to in-progress: rebase and resolve job S-0141-20261218T202928Z: flai stream sync S-0141 could not rebase story/S-0141 onto main, and its close-out did not run; its output is in /home/alex/git/bytepunx/authstar/.flai-cache/verify/jobs/S-0141.log; its agent syncs it, closes out again, and moves it to review
- 2026-12-18T21:00:02Z: moved to in-progress: rebase and resolve job S-0141-20261218T210002Z: flai stream sync S-0141 could not rebase story/S-0141 onto main, and its close-out did not run; its output is in /home/alex/git/bytepunx/authstar/.flai-cache/verify/jobs/S-0141.log; its agent syncs it, closes out again, and moves it to review
