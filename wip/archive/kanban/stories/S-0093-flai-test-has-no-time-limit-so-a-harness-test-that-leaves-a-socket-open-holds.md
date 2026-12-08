---
id: S-0093
type: story
nature: improvement
title: flai test has no time limit, so a harness test that leaves a socket open holds the call until the MCP tool times out
status: done
owner: bytepunx
created: 2026-12-05T23:39:35Z
updated: 2026-12-08T05:30:03Z
transitions:
  - to: ready
    at: 2026-12-07T01:32:50Z
    by: alex
  - to: in-progress
    at: 2026-12-07T22:43:35Z
    by: agent-S-0093
  - to: review
    at: 2026-12-07T23:03:51Z
    by: agent-S-0093
  - to: in-progress
    at: 2026-12-07T23:14:42Z
    by: flai
  - to: review
    at: 2026-12-07T23:20:56Z
    by: agent-S-0093
  - to: in-progress
    at: 2026-12-07T23:39:43Z
    by: bytepunx
  - to: review
    at: 2026-12-08T03:03:50Z
    by: agent-S-0093
  - to: done
    at: 2026-12-08T05:30:03Z
    by: bytepunx
blocked:
  - from: 2026-12-07T23:41:06Z
    until: 2026-12-08T02:49:57Z
    reason: awaiting the operator on TH-0185
tags: []
topics: [testing]
touches: [scripts/test-bounded.sh, scripts/test-bounded.test.sh, scripts/test.sh, system-flow.yaml, scripts/README.md, design/issues/I-0058-flai-test-has-no-time-limit-so-a-harness-test-that-leaves-a-socket-open-holds.md, design/issues/summary.md, design/issues/I-0079-keep-crashes-on-an-unhandled-pg-error-event-and-its-first-request-after-a.md, design/issues/I-0084-after-their-signet-coordinated-restarts-in-a-fresh-namespace-portcullis-s-call.md, design/issues/I-0086-kluster-teardown-of-a-story-sent-back-from-review-answers-a-stale-checks-job.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 2500
  priced_by: harness
  turns:
    - day: 2026-12-07
      ceremony: 3
      work: 101
    - day: 2026-12-08
      ceremony: 2
      work: 15
  models:
    - model: claude-opus-5-5
      input: 302
      output: 57115
      cache_read: 26397063
      cache_write: 525092
      cost: 10.5476
  strategic:
    - kind: planner
      seconds: 22
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 58
          output: 3245
          cache_read: 2831640
          cache_write: 39722
          cost: 1.3369
    - kind: orchestrator
      seconds: 124
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 97
          output: 709
          cache_read: 2891181
          cache_write: 410994
          cost: 3.5451
cost_of_delay:
  inputs:
    time_lost_per_cycle: 30m
    by: flai
    at: 2026-12-05T23:39:35Z
  value: 75
  by: planner-S-0093
  at: 2026-12-06T07:25:13Z
forecast:
  duration: 1h30m
  delivery: 2026-12-08T11:53:00Z
  basis: "Its own forecast of 1h30m; 1st in the pull order with an in-progress limit of 2, behind S-0088."
  by: flai
  at: 2026-12-07T22:43:31Z
finalized:
  by: alex
  at: 2026-12-07T01:32:49Z
---
# S-0093 flai test has no time limit, so a harness test that leaves a socket open holds the call until the MCP tool times out

## Goal

This story remediates [I-0058](../../../design/issues/I-0058-flai-test-has-no-time-limit-so-a-harness-test-that-leaves-a-socket-open-holds.md), "flai test has no time limit, so a harness test that leaves a socket open holds the call until the MCP tool times out". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0058 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0058 is closed with `flai issue close I-0058 --reason` saying what fixed it

## Tasks
- T-0392 Add scripts/test-bounded.sh and a test that reproduces I-0058's hang against it
- T-0394 Run the harness tier's tests under the bound and the new test in the scripts tier
- T-0396 Close I-0058 naming the bound that fixed it

## Notes

Cost of delay inputs set by flai from I-0058. time_lost_per_cycle 30m: 30m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-28T22:53:19Z, 7 days before this story).

### Planning

Proposed fix, from I-0058's one instance (S-0058's T-0248: `node --test scripts/harness-config.test.mjs` never exited because a loopback WebSocket test left a socket open, and `flai test` held the call 30 minutes): authstar bounds each test command of the `harness` tier in time. A new `scripts/test-bounded.sh <seconds> <command...>` runs the command, stops it once the limit passes, and fails naming the command and the limit. `scripts/test.sh harness` runs `node --test` with `--test-timeout` under it, so a test that waits forever fails with its own name and a file whose open handle keeps node alive is stopped with the file's name. `golden-path-port-forward.test.sh`, which opens loopback ports too, runs under it as well. A per-tier timeout in the manifest's `tests` is flai's (system-flow), not this repository's: `flai test --help` offers none, so it is left out here.

Touches, each from:

- `scripts/test-bounded.sh`: layout. The new bounded runner, a purpose-named script under `scripts/` as tooling.md asks.
- `scripts/test-bounded.test.sh`: layout. The test that reproduces I-0058: a throwaway `.test.mjs` in a temporary folder that leaves a server listening must be stopped within the limit, exit non-zero, and be named. Shell tests under `scripts/` run in the `scripts` tier (D-0067).
- `scripts/test.sh`: design. I-0058 names it; the `harness` arm runs the bound, the `scripts` arm runs the new test.
- `system-flow.yaml`: design. The `scripts` tier's paths gain the two new files and the `harness` tier's gain `scripts/test-bounded.sh`, written with `flai manifest set` by the story's agent (D-0139).
- `scripts/README.md`: layout. Its table lists every script and what `test.sh` runs.
- `design/issues/I-0058-flai-test-has-no-time-limit-so-a-harness-test-that-leaves-a-socket-open-holds.md`: declared by the goal and criterion 2; `flai issue close` writes it.

`flai touches suggest S-0093` listed nothing, since the story declared no touches.

No `after`: the story reads no other open story's output.

Figures:

- Cost of delay: 75 USD a week, `flai cod`'s figure from flai's input of 30m lost per 168h cycle at 150 USD an hour. It stands: the input is the issue's own measure.
- Forecast: 1h30m, delivery 2026-12-06T16:44:00Z. `flai forecast` gave 15m (107 s per size unit over 13 improvement stories, size 8) and delivery 15:29Z. Raised because a change to `scripts/test.sh` and `system-flow.yaml` selects every test tier in the close-out, integration and smoke with a kluster deploy among them, and the plan has three tasks in three layers. Delivery moved by the same 75m.
- 2026-12-07T23:14:42Z: moved to in-progress: flai serve's checks of S-0093 against its kluster namespace ended failed, at the check golden-path, at commit 87b6d663265b
- 2026-12-07T23:39:43Z: moved to in-progress: Failing checks in the deploy
