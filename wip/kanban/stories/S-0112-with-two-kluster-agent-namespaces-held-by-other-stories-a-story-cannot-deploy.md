---
id: S-0112
type: story
nature: improvement
title: With two kluster agent namespaces held by other stories, a story cannot deploy before review
status: backlog
owner: bytepunx
created: 2026-12-09T01:07:18Z
updated: 2026-12-10T21:51:31Z
transitions: []
tags: []
topics: [kluster, workflow]
touches: [design/issues/I-0049-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md, design/issues/summary.md]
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
      seconds: 30
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 39
          output: 6672
          cache_read: 1692610
          cache_write: 45733
          cost: 0.9909
    - kind: orchestrator
      seconds: 9
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 7
          output: 46
          cache_read: 247828
          cache_write: 39858
          cost: 0.3088
cost_of_delay:
  inputs:
    time_lost_per_cycle: 19m
    by: flai
    at: 2026-12-09T01:07:18Z
  value: 47.5
  by: planner-S-0112
  at: 2026-12-10T20:40:09Z
forecast:
  duration: 20m
  delivery: 2026-12-11T00:42:00Z
  basis: "flai forecast's 5m (median of 20 done improvement stories at size 2) raised to 20m for the confirmation commands, the closing commit, and the close-out; 10th in the pull order with an in-progress limit of 2, so its delivery moves 15m later than flai's."
  by: planner-S-0112
  at: 2026-12-10T20:40:09Z
finalized:
  by: bytepunx
  at: 2026-12-10T21:51:31Z
---
# S-0112 With two kluster agent namespaces held by other stories, a story cannot deploy before review

## Goal

This story remediates [I-0049](../../../design/issues/I-0049-with-two-kluster-agent-namespaces-held-by-other-stories-a-story-cannot-deploy.md), "With two kluster agent namespaces held by other stories, a story cannot deploy before review". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0049 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0049 is closed with `flai issue close I-0049 --reason` saying what fixed it

## Tasks
- T-0468 Confirm the installed flai counts no namespace kept from review, and close I-0049 on system-flow S-0896's fix

## Notes

Cost of delay inputs set by flai from I-0049. time_lost_per_cycle 19m: 10m per occurrence × 3 occurrences ÷ 1.6 cycles of 168h (first reported 2026-11-28T00:37:45Z, 11 days before this story).

### Planning

Planned by planner-S-0112 on 2026-12-10.

Proposed fix: none in authstar. The cause is already fixed in flai.

- **The cause.** Each of I-0049's three instances came while more stories were in progress than `kluster.agent_namespaces` (2). The extras were stories that flai serve sent back from review, which ignores the in-progress limit. S-0099 and S-0100 were both sent back on 2026-12-09, and S-0106 was refused at 01:04Z. S-0092 found the same cause and was cancelled, and the operator filed it upstream as system-flow I-0453.
- **The fix.** system-flow S-0896 (accepted 2026-12-09T10:05Z) closed I-0453 under its ADR-0349. A namespace a story kept from review across a send-back no longer counts against `kluster.agent_namespaces`. Its test `TestStoriesSentBackFromReviewDoNotCountAgainstTheLimit` in `flai/internal/serve` reproduces the instance and fails without the fix.
- **The host.** The installed flai 1.115.54 (commit fb37bbcd8, built 2026-12-10T04:13Z) contains S-0896's commit 48c288375. `flai kluster deployments --json --with-limit` already answers the `kept` list ADR-0349 adds. The last refusal it records is 2026-12-09T19:01Z, before that build.
- **What stays.** A sent-back story that tears its namespace down and deploys again counts, by ADR-0349's design. So does one whose deploy in place an older flai wrote. D-0072's advice remains for that case. Revisiting it is the curator's job, not this story's.
- **The test.** The test that fits is the upstream one, so authstar adds none. Criterion 1 is met by the installed fix and that test, without rewording.

Touches:

| Path | Source | Why |
|------|--------|-----|
| `design/issues/I-0049-…-cannot-deploy.md` | design | criterion 2 closes it |
| `design/issues/summary.md` | design | `flai issue close` rewrites its row |

`flai touches suggest` listed nothing, because the story declared no touches. No script, doc, or manifest path changes, since the fault was never on an authstar path. No folder touch, and no `after`.

Figures:

- **Forecast.** 20m, up from flai's 5m. flai sizes the story at 2 criteria and 0 touches. The agent still runs the confirmation commands, closes the issue with a commit, and waits for the close-out. Delivery moves 15m later to match.
- **Cost of delay.** 47.50 USD a week, as `flai cod` works out from the 19m input at 150 USD an hour. Kept as computed. The fix is installed, but no send-back has yet run under it on this host to show the loss has stopped.
