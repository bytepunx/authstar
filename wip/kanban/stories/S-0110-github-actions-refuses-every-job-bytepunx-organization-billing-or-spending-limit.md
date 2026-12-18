---
id: S-0110
type: story
nature: remediation
title: "GitHub Actions refuses every job: bytepunx organization billing or spending limit"
status: backlog
owner: bytepunx
created: 2026-12-08T05:38:50Z
updated: 2026-12-18T21:06:38Z
transitions: []
tags: []
topics: [ci]
touches: [design/issues/I-0003-github-actions-refuses-every-job-bytepunx-organization-billing-or-spending-limit.md, design/issues/summary.md, wip/agents/S-0110.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: sum
  seconds: 0
  models: []
  strategic:
    - kind: planner
      seconds: 99
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 28
          output: 7818
          cache_read: 1072919
          cache_write: 80856
          cost: 1.0179
    - kind: orchestrator
      seconds: 105
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 33
          output: 251
          cache_read: 1175835
          cache_write: 167576
          cost: 1.4603
cost_of_delay:
  inputs:
    time_lost_per_cycle: 2m
    by: orchestrator
    at: 2026-12-18T21:04:30Z
  value: 5
  by: planner-S-0110
  at: 2026-12-18T21:06:38Z
forecast:
  duration: 8m
  delivery: 2026-12-18T21:49:00Z
  basis: "flai forecast: median 94 s per unit of size over 5 done remediation stories on claude-opus-5-5, times size 5; kept, the work is two gh reads and one flai issue close."
  by: planner-S-0110
  at: 2026-12-18T21:06:38Z
finalized:
  by: bytepunx
  at: 2026-12-09T05:17:56Z
---
# S-0110 GitHub Actions refuses every job: bytepunx organization billing or spending limit

## Goal

This story remediates [I-0003](../../../design/issues/I-0003-github-actions-refuses-every-job-bytepunx-organization-billing-or-spending-limit.md), "GitHub Actions refuses every job: bytepunx organization billing or spending limit". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0003 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0003 is closed with `flai issue close I-0003 --reason` saying what fixed it

## Tasks
- T-0438 Confirm GitHub Actions starts jobs on bytepunx/authstar and record the evidence
- T-0439 Close I-0003 with the reason that the organization's billing was fixed

## Notes

### Planning

Proposed solution: none to build. The cause was the bytepunx organization's GitHub billing, outside the repository, and it no longer occurs. On 2026-12-09 `gh run list` showed jobs starting and completing on `bytepunx/authstar`, back to at least 2026-11-06T18:15:58Z. On 2026-12-18 it showed the same: the newest runs, at 2026-12-16T08:15:54Z to 08:15:58Z, include successful `Release images` runs such as 49751509621 and 49751498435. The failed runs in that batch are job failures, not refusals. `CI` 49751508183 failed at `npm test` in its `node (keep)` job, and `system-flow check` 49751508210 failed at its conformance step with exit code 127. Neither is I-0003's cause, and neither is this story's scope. The story records that evidence and closes I-0003. No test fits: the refusal comes from GitHub's billing for the organization, which no test in this repository can reproduce.

Touches:

| Path | Source | Why |
|------|--------|-----|
| `design/issues/I-0003-github-actions-refuses-every-job-bytepunx-organization-billing-or-spending-limit.md` | declared, design | `flai issue close I-0003 --commit` writes the issue's status and reason |
| `design/issues/summary.md` | declared, layout | `flai issue close` rewrites the issues summary with the issue's file |
| `wip/agents/S-0110.md` | declared, layout | the narrative records the run IDs that show jobs start |

`flai touches suggest S-0110` listed other issue files under `design/issues/` and `design/tech/tech-stack.md`, each in at most 5% of the commits that changed the declared touches. None is kept: they co-change only because flai writes issue files in batches, and this story closes I-0003 alone. No folder touch is kept. The story removes or renames nothing, so no `--refs` run applies.

Topic `ci`: the story is about the repository's GitHub Actions.

Forecast: `flai forecast` on 2026-12-18 gave 8m, delivery 2026-12-18T21:49:00Z, from the median 94 s per unit of size over 5 done remediation stories on claude-opus-5-5, times size 5. Kept: the work is two `gh` reads and one `flai issue close`, which is no more than a typical remediation. It replaces the 6m of the first plan, which drew on a different sample.

Cost of delay: 5.00 USD a week, as `flai cod S-0110` works it out from the input the orchestrator set on 2026-12-18, `time_lost_per_cycle` 2m: 2m lost per 168h cycle at 150 USD an hour, one cycle a week. Kept: the issue's cause is gone, so delay costs only the open blocker issue's noise in the issues summary.

No `after`: the story reads no other story's output.
