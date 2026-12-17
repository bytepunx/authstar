---
id: S-0121
type: story
nature: improvement
title: "flai check finds `roles.baseline` outside the story at close-out"
status: done
owner: bytepunx
created: 2026-12-15T23:58:26Z
updated: 2026-12-17T20:30:52Z
transitions:
  - to: ready
    at: 2026-12-16T02:58:34Z
    by: orchestrator
  - to: in-progress
    at: 2026-12-17T12:54:43Z
    by: agent-S-0121
  - to: review
    at: 2026-12-17T12:57:57Z
    by: agent-S-0121
  - to: done
    at: 2026-12-17T20:30:52Z
    by: bytepunx
tags: [tooling, system-flow]
topics: [tooling]
touches: [design/workflows/roles/assistant.md, design/workflows/roles/README.md, design/workflows/roles/orchestrator.md, design/workflows/roles/planner.md, design/workflows/roles/curator.md, design/workflows/README.md, design/workflows/board.md, design/workflows/formulas/README.md, design/workflows/formulas/publish.md, design/conventions/delegation.md, design/conventions/git.md, design/conventions/strategic-agents.md, design/conventions/tooling.md, design/conventions/work-management.md, scripts/close-out.sh, opencode.json, ".opencode/plugins/flai-guard.js", system-flow.yaml, system-flow.lock.yaml, design/issues/I-0102-flai-check-finds-roles-baseline-outside-the-story-at-close-out.md, design/issues/summary.md, design/conventions/continuous-improvement.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 203
  priced_by: harness
  turns:
    - day: 2026-12-17
      ceremony: 2
      work: 21
  models:
    - model: claude-opus-5-5
      input: 50
      output: 7090
      cache_read: 2667478
      cache_write: 131227
      cost: 1.7253
  strategic:
    - kind: planner
      seconds: 334
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 84
          output: 25883
          cache_read: 4198182
          cache_write: 124054
          cost: 2.3501
    - kind: orchestrator
      seconds: 164
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 56
          output: 402
          cache_read: 1842969
          cache_write: 256764
          cost: 2.2502
cost_of_delay:
  inputs:
    time_lost_per_cycle: 10m
    by: orchestrator
    at: 2026-12-16T02:56:45Z
  value: 25
  by: planner-S-0121
  at: 2026-12-16T02:57:37Z
forecast:
  duration: 45m
  delivery: 2026-12-17T20:16:00Z
  basis: "Its own forecast of 45m; 1st in the pull order with an in-progress limit of 2, behind S-0112."
  by: flai
  at: 2026-12-17T12:54:37Z
finalized:
  by: orchestrator
  at: 2026-12-16T02:58:10Z
---
# S-0121 flai check finds `roles.baseline` outside the story at close-out

## Goal

This story remediates [I-0102](../../../design/issues/I-0102-flai-check-finds-roles-baseline-outside-the-story-at-close-out.md), "flai check finds `roles.baseline` outside the story at close-out". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0102 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0102 is closed with `flai issue close I-0102 --reason` saying what fixed it

## Tasks
- T-0501 Upgrade the system-flow template from 1.1.24 to its newest release so design/workflows/roles/assistant.md exists
- T-0502 Close I-0102 naming the template upgrade that added assistant.md

## Notes

### Planning

Cause. I-0102's four instances (S-0116, S-0099, S-0100, S-0103) all name one finding. `design/workflows/roles/assistant.md` is missing, flai 1.122.7 runs the assistant role from the baseline it carries, and `flai check` advises `roles.baseline`: "run flai upgrade to add the file from the template". The project is on system-flow template 1.1.24 (`system-flow.yaml`, `system-flow.lock.yaml`, checked 2026-12-16). None of the cached template releases up to 1.1.71 (`~/.flai/cache/templates`) ships `assistant.md`. The release that adds it is newer than 1.1.71.

Proposed fix: `flai upgrade --keep-all` to the newest template release (D-0012: template upgrades run with `--keep-all`). S-0024 fixed I-0019's `roles.definition` the same way. On main, every template file the upgrade replaces still matches 1.1.24, so the upgrade should replace each one without conflict. The alternative, writing `assistant.md` by hand, puts a baseline file in place outside the lock and leaves the next upgrade a conflict, so it is not planned. If the newest release ships no `assistant.md`, T-0501 stops and asks rather than writing it. The orchestrator approved this plan on TH-0241.

Test: no project code is involved. The reproduction is unscoped `flai check --strict`, which reports `roles.baseline` on main today and must report none on the branch.

Touches, and where each came from. The story declared none. `flai touches suggest` on seeds of the roles README, the lock, and I-0102 lists the files of past template upgrades (the conventions, `CLAUDE.md`, `Makefile`, the ADR template). Only those that changed between templates 1.1.24 and 1.1.71 are kept. A release after 1.1.71 may change more files; T-0501's `task_done` widens the touches for those.

| Path | Source | Why |
|------|--------|-----|
| `design/workflows/roles/assistant.md` | design | The file I-0102 names; the upgrade adds it |
| `design/workflows/roles/README.md`, `orchestrator.md`, `planner.md`, `curator.md` | co-change, layout | Changed between 1.1.24 and 1.1.71 |
| `design/workflows/README.md`, `design/workflows/formulas/README.md` | layout | Changed between 1.1.24 and 1.1.71 |
| `design/workflows/board.md` | layout | Added by the template after 1.1.24 |
| `design/workflows/formulas/publish.md`, `scripts/fetch.sh` | layout | No longer shipped by 1.1.71; the upgrade may remove them |
| `design/conventions/delegation.md`, `git.md`, `strategic-agents.md`, `tooling.md`, `work-management.md` | co-change, layout | Changed between 1.1.24 and 1.1.71 |
| `docs/operators/index.md` | layout | Rendered from a template file changed after 1.1.24 |
| `.github/workflows/system-flow-check.yml`, `scripts/close-out.sh`, `scripts/README.md` | layout | Changed between 1.1.24 and 1.1.71 |
| `opencode.json`, `.opencode/plugins/flai-guard.js` | layout | Added by the template after 1.1.24 |
| `system-flow.yaml`, `system-flow.lock.yaml` | co-change, layout | The upgrade records the release applied and the file hashes |
| `design/issues/I-0102-flai-check-finds-roles-baseline-outside-the-story-at-close-out.md` | design | Criterion 2 closes it |
| `design/issues/summary.md` | co-change | `flai issue close` rewrites the summary with the issue |

No folder touch is kept. No `after`: S-0121 reads no other story's output. S-0117, in review, changes `.github/workflows/system-flow-check.yml`, `system-flow.yaml`, and `scripts/README.md`. If it is accepted first, `--keep-all` keeps its edits of those files and the upgrade does not apply the template's. The trial merge judges the overlap.

Figures:

- Forecast: `flai forecast` gives 53m (117 s per unit of size over 17 done improvement stories, size 27 from 2 criteria and 25 touches). Lowered to 45m: one `flai upgrade` writes most of the 25 touches, and S-0024's like upgrade took 1610 s. It stays above S-0024 because the jump is about 50 releases rather than two, and a close-out that changes `scripts/close-out.sh` and `system-flow.yaml` may select every test tier. Delivery is flai's, 2026-12-16T16:51:00Z, as 13th in the pull order.
- Cost of delay: 25.00 USD a week, as `flai cod` works it out from the input the orchestrator set on TH-0241: a `time_lost_per_cycle` of 10m, at 150 USD an hour over one 168h cycle a week. It stands as worked out, since nothing in the story calls for a different value.
