---
id: S-0110
type: story
nature: remediation
title: "GitHub Actions refuses every job: bytepunx organization billing or spending limit"
status: backlog
owner: bytepunx
created: 2026-12-08T05:38:50Z
updated: 2026-12-16T08:40:59Z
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
    - kind: orchestrator
      seconds: 11
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 6
          output: 35
          cache_read: 254072
          cache_write: 28491
          cost: 0.302
forecast:
  duration: 6m
  delivery: 2026-12-16T14:21:00Z
  basis: "Its own forecast of 6m; 12th in the pull order with an in-progress limit of 2, behind S-0107, S-0109, S-0111, S-0112, S-0118, S-0119, S-0121, S-0122, S-0124, S-0125, S-0130, S-0131 and S-0132."
  by: flai
  at: 2026-12-16T08:40:59Z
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

Proposed solution: none to build. The cause was the bytepunx organization's GitHub billing, outside the repository, and it no longer occurs. On 2026-12-09 `gh run list` showed jobs starting and completing on `bytepunx/authstar`: successful `Release images` runs (for example 48194207064 at 2026-12-09T00:14:27Z, 48160217727 at 2026-12-08T21:00:28Z), and successful runs back to at least 2026-11-06T18:15:58Z. The failed runs in that window are job failures, not refusals. `system-flow check` 48194212222 failed on markdown lint findings, and `CI` failed in its jobs. Neither is I-0003's cause, and neither is this story's scope. The story records that evidence and closes I-0003. No test fits: the refusal comes from GitHub's billing for the organization, which no test in this repository can reproduce.

Touches:

| Path | Source | Why |
|------|--------|-----|
| `design/issues/I-0003-github-actions-refuses-every-job-bytepunx-organization-billing-or-spending-limit.md` | design | `flai issue close I-0003 --commit` writes the issue's status and reason |
| `design/issues/summary.md` | layout | `flai issue close` rewrites the issues summary with the issue's file |
| `wip/agents/S-0110.md` | layout | the narrative records the run IDs that show jobs start |

`flai touches suggest S-0110` listed nothing: the story declared no touches. No folder touch is kept.

Topic `ci` added: the story is about the repository's GitHub Actions.

Forecast: `flai forecast` gave 6m, delivery 2026-12-09T03:23:00Z, from the median of 46 done remediation stories at size 2. Kept: the work is two `gh` reads and one `flai issue close`, which is no more than a typical remediation.

Cost of delay: no value yet. The story has no cost of delay inputs and no epic, so `flai cod S-0110` cannot work one out. The inputs are asked of the operator on the plan's thread.

No `after`: the story reads no other story's output.
