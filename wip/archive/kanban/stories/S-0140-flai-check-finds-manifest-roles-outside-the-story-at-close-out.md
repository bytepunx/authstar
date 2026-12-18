---
id: S-0140
type: story
nature: improvement
title: "flai check finds `manifest.roles` outside the story at close-out"
status: done
owner: bytepunx
created: 2026-12-17T08:24:51Z
updated: 2026-12-18T19:51:36Z
transitions:
  - to: ready
    at: 2026-12-18T17:30:56Z
    by: orchestrator
  - to: in-progress
    at: 2026-12-18T19:36:47Z
    by: agent-S-0140
  - to: review
    at: 2026-12-18T19:38:41Z
    by: agent-S-0140
  - to: done
    at: 2026-12-18T19:51:36Z
    by: bytepunx
tags: [tooling, system-flow]
topics: [tooling]
touches: [design/issues/I-0112-flai-check-finds-manifest-roles-outside-the-story-at-close-out.md, design/issues/summary.md]
after: [S-0121]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 123
  priced_by: harness
  turns:
    - day: 2026-12-18
      work: 16
  models:
    - model: claude-opus-5-5
      input: 38
      output: 5166
      cache_read: 1637952
      cache_write: 114282
      cost: 1.3453
  strategic:
    - kind: planner
      seconds: 162
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 46
          output: 12827
          cache_read: 1933769
          cache_write: 108186
          cost: 1.509
    - kind: orchestrator
      seconds: 189
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 51
          output: 350
          cache_read: 1800293
          cache_write: 224203
          cost: 2.1844
cost_of_delay:
  inputs:
    time_lost_per_cycle: 5m
    by: orchestrator
    at: 2026-12-17T08:27:35Z
  value: 12.5
  by: planner-S-0140
  at: 2026-12-17T08:27:54Z
forecast:
  duration: 10m
  delivery: 2026-12-18T21:36:00Z
  basis: "Its own forecast of 10m; 1st in the pull order with an in-progress limit of 2, with nothing ahead of it."
  by: flai
  at: 2026-12-18T19:36:41Z
finalized:
  by: orchestrator
  at: 2026-12-17T08:29:03Z
---
# S-0140 flai check finds `manifest.roles` outside the story at close-out

## Goal

This story remediates [I-0112](../../../design/issues/I-0112-flai-check-finds-manifest-roles-outside-the-story-at-close-out.md), "flai check finds `manifest.roles` outside the story at close-out". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0112 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0112 is closed with `flai issue close I-0112 --reason` saying what fixed it

## Tasks
- T-0589 Confirm S-0121's template upgrade cleared manifest.roles and close I-0112

## Notes

### Planning

Cause. I-0112's one instance (S-0109, 2026-12-17) names `system-flow.yaml`: "roles.assistant names no role a role file defines, so nothing reads it". `system-flow.yaml` line 204 gives `roles.assistant` its permissions, but `design/workflows/roles/` holds no `assistant.md` (checked 2026-12-17: analyzer, curator, orchestrator, planner, README). Unscoped `flai check` on main reports this finding next to `roles.baseline` on that missing file, which is I-0102.

Proposed fix: none of S-0140's own. S-0121 remediates I-0102 by upgrading the system-flow template from 1.1.24 with `flai upgrade --keep-all`, which adds `design/workflows/roles/assistant.md`. With that file in place, the role `roles.assistant` names is defined, and `manifest.roles` has nothing to report. S-0140 confirms that on a branch synced after S-0121's acceptance and closes I-0112 naming S-0121. Removing `roles.assistant` from `system-flow.yaml` would also silence the finding, but it throws away the operator's assistant permissions, and `system-flow.yaml` beyond `name`, `description`, and `dashboard` is not an agent's to edit, so it is not planned. If the finding outlives S-0121, T-0589 stops and asks the operator on a thread instead. TH-0272 also proposes folding S-0140 into S-0121.

`after`: S-0121. S-0140 reads S-0121's output on main: the file `design/workflows/roles/assistant.md` its template upgrade writes, which is what clears the finding. Without it there is nothing to close.

Test: no project code is involved. The reproduction is unscoped `flai check`, which reports `manifest.roles` on `system-flow.yaml` on main today and must report none on the branch.

Touches, and where each came from. The story declared none. `flai touches suggest` on seeds of `system-flow.yaml`, the roles README, and I-0112 lists the scripts and conventions past manifest and template changes touched (`scripts/README.md`, `scripts/test.sh`, `integration/README.md`); S-0140 changes none of them, since S-0121 writes the upgrade, so none is kept.

| Path | Source | Why |
|------|--------|-----|
| `design/issues/I-0112-flai-check-finds-manifest-roles-outside-the-story-at-close-out.md` | design | Criterion 2 closes it |
| `design/issues/summary.md` | co-change | `flai issue close` rewrites the summary with the issue |

No folder touch is kept.

Figures:

- Forecast: `flai forecast` gives 5m (147 s per unit of size over 22 done improvement stories, size 2 from 2 criteria and no touches). Raised to 10m, the same rate at size 4 once the two touches are counted; the close-out's markdown tier is most of it. Delivery is flai's, 2026-12-17T22:42:00Z, as 23rd in the pull order.
- Cost of delay: 12.50 USD a week, as `flai cod` works it out from the input the orchestrator set after TH-0272: a `time_lost_per_cycle` of 5m, at 150 USD an hour over one 168h cycle a week. It stands as worked out: the finding is advisory and stops no close-out, so nothing calls for a different value.
