---
id: T-0601
type: task
nature: improvement
title: Give design/workflows/board.md the validate lane after review, as template 1.1.90's board has it
status: done
parent: S-0144
owner: bytepunx
created: 2026-12-22T03:31:40Z
updated: 2026-12-22T07:05:49Z
transitions:
  - to: ready
    at: 2026-12-22T07:05:32Z
    by: agent-S-0144
  - to: in-progress
    at: 2026-12-22T07:05:32Z
    by: agent-S-0144
  - to: done
    at: 2026-12-22T07:05:49Z
    by: agent-S-0144
stream: S-0144
tags: [workflow]
touches: [design/workflows/board.md]
after: [T-0600]
usage:
  source: log
  seconds: 17
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 6
      output: 892
      cache_read: 383916
      cache_write: 11368
      cost: 0.1856
  strategic:
    - kind: orchestrator
      seconds: 5
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 1
          output: 13
          cache_read: 74539
          cache_write: 1344
          cost: 0.083
---
# T-0601 Give design/workflows/board.md the validate lane after review, as template 1.1.90's board has it

## Work

Change the front matter of `design/workflows/board.md` as `template/root/design/workflows/board.md` in system-flow at template 1.1.90 has it, and as `docs/operators/runbooks/change-the-board.md` § Run stories onto main through the validating lane lists the lines:

- `review` becomes `{name: review, kind: waiting, limit: true}`, with no `runs`.
- Add `{name: validate, aliases: [validating], kind: waiting, limit: true, runs: {suites: [integration], kluster: [deploy, checks]}}` between `review` and `done`. The suites are `[integration]` alone, as TH-0290 settled: no `smoke`.
- Replace the baseline's review-to-done move for epics and stories with the template's moves: review to validate for stories by `[flai, operator]` with `children-closed` and `criteria-ticked`; review to validate for epics with `criteria-ticked`; validate to done for epics and stories by `[acceptance]` with the `accept` effect, `children-closed`, `criteria-ticked`, `kluster-verified`, and `verify: all`; validate to in-progress as a send-back with `reason-given`, `not-blocked`, and `task-after`; validate to review for epics and stories with `reason-given`.
- The cascade cancels from `[review, validate]`. Tasks keep their moves from review and from in-progress to done.
- Keep the move to review's `verify: {suites: all, severity: warn}`, `verify_at`, and the timers as they are.

Rewrite the body's prose as the template's is, saying the lane runs the `integration` suite and the cluster's deploy and checks. Waits for T-0600, since `flai check` reports `workflow.suite` on a lane that names `integration` before any tier is in that suite.

## Done when

- [ ] The front matter of `design/workflows/board.md` has the states and moves listed under Work, and the body says what the lane runs here.
- [ ] `flai check --strict` in the worktree passes, with no `workflow.suite` and no `board.wip-state` finding.
- [ ] `flai board` in the worktree shows the `validate` column.

## Notes
