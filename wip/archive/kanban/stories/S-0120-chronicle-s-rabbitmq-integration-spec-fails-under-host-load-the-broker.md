---
id: S-0120
type: story
nature: remediation
title: "chronicle's RabbitMQ integration spec fails under host load: the broker container logs no \"Server startup complete\" within testcontainers' 30 s wait"
status: done
owner: bytepunx
created: 2026-12-15T23:58:25Z
updated: 2026-12-22T08:29:04Z
transitions:
  - to: ready
    at: 2026-12-18T21:05:23Z
    by: orchestrator
  - to: in-progress
    at: 2026-12-18T21:42:02Z
    by: agent-S-0120
  - to: review
    at: 2026-12-18T21:51:06Z
    by: agent-S-0120
  - to: in-progress
    at: 2026-12-19T07:30:10Z
    by: flai
  - to: review
    at: 2026-12-22T08:17:01Z
    by: bytepunx
  - to: validate
    at: 2026-12-22T08:22:21Z
    by: flai
  - to: done
    at: 2026-12-22T08:29:04Z
    by: bytepunx
tags: [chronicle, tests]
topics: [testing, integration, chronicle]
touches: [design/issues/I-0098-chronicle-s-rabbitmq-integration-spec-fails-under-host-load-the-broker.md, design/issues/summary.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 555
  priced_by: harness
  turns:
    - day: 2026-12-18
      ceremony: 1
      work: 35
  models:
    - model: claude-opus-5-5
      input: 80
      output: 11917
      cache_read: 4195483
      cache_write: 122170
      cost: 2.0551
  strategic:
    - kind: planner
      seconds: 120
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 30
          output: 10201
          cache_read: 1208737
          cache_write: 86573
          cost: 1.1385
    - kind: orchestrator
      seconds: 180
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 50
          output: 469
          cache_read: 1883308
          cache_write: 272632
          cost: 2.3409
cost_of_delay:
  inputs:
    time_lost_per_cycle: 10m
    by: flai
    at: 2026-12-15T23:58:25Z
  value: 25
  by: planner-S-0120
  at: 2026-12-16T02:51:02Z
forecast:
  duration: 20m
  delivery: 2026-12-18T22:21:00Z
  basis: "Its own forecast of 20m; 1st in the pull order with an in-progress limit of 2, behind S-0114 and S-0137."
  by: flai
  at: 2026-12-18T21:21:53Z
finalized:
  by: orchestrator
  at: 2026-12-18T21:04:33Z
---
# S-0120 chronicle's RabbitMQ integration spec fails under host load: the broker container logs no "Server startup complete" within testcontainers' 30 s wait

## Goal

This story remediates [I-0098](../../../design/issues/I-0098-chronicle-s-rabbitmq-integration-spec-fails-under-host-load-the-broker.md), "chronicle's RabbitMQ integration spec fails under host load: the broker container logs no "Server startup complete" within testcontainers' 30 s wait". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0098 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0098 is closed with `flai issue close I-0098 --reason` saying what fixed it

## Tasks
- T-0499 Confirm under host load that chronicle's RabbitMQ integration spec starts the broker within S-0100's 90 s timeout
- T-0500 Close I-0098 naming S-0100's 90 s broker startup timeout and the runs under load that confirm it

## Notes

Cost of delay inputs set by flai from I-0098. time_lost_per_cycle 10m: 10m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-12-09T01:32:58Z, 6.9 days before this story; under one cycle counts as one).

### Planning

Proposed solution, from I-0098's instance: the fix is already on main. S-0100 (accepted 2026-12-16T02:03:40Z) made `chronicle/spec/integration/rabbitmq.integration.spec.ts` start the broker through `chronicle/spec/lib/rabbitmq-broker.ts`. That helper uses a 90 s startup timeout in place of `@testcontainers/rabbitmq`'s 30 s, in commit a86523a3 (2026-12-16T01:50:22Z). I-0098's only instance, S-0099's close-out at ec07a30 (2026-12-09T01:32:58Z), ran before that commit, and the instance itself names S-0100 as the expected fix. S-0100 also added `chronicle/spec/behavior/rabbitmq-broker.spec.ts`, which reproduces the cause: the package's own container waits 30 000 ms, and the helper's waits `BROKER_STARTUP_TIMEOUT_MS`. That spec is the test criterion 1 asks for. So this story confirms the fix holds under host load and closes I-0098. It changes code only if a run still fails under load.

Tasks, in two layers:

| Layer | Task | after |
|-------|------|-------|
| 1 | T-0499 runs the chronicle tier at least five times, two under load | — |
| 2 | T-0500 closes I-0098, citing T-0499's runs | T-0499 |

Touches, and where each came from:

| Path | Source | Why |
|------|--------|-----|
| chronicle/spec/lib/rabbitmq-broker.ts | design | The 90 s timeout lives here; T-0499 changes it only if a startup is still too slow under load |
| design/issues/I-0098-chronicle-s-rabbitmq-integration-spec-fails-under-host-load-the-broker.md | design | Criterion 2: `flai issue close` writes it |
| design/issues/summary.md | layout | Regenerated when an issue closes, as for S-0104 |

The story declared no touches. `flai touches suggest` from the spec and the issue found only `chronicle/TESTING.md` (2 of 3 commits), which S-0100 already updated for the helper. It is left out unless the timeout changes. `chronicle/spec/integration/rabbitmq.integration.spec.ts` is left out too, because it already uses the helper and its hook bound. No folder touches.

Figures:

- Forecast 20m, raised from flai's 5m (140 s per size unit × size 2). The work is at least five runs of the chronicle integration tier, two of them under load. Each run starts a broker that takes 17–32 s (S-0087's measurements, S-0100's notes). Then come the close-out and the issue close. S-0104, the same confirm-and-close shape, was forecast 20m.
- Cost of delay value 25.00 USD a week, as `flai cod` answers: 10m lost per 168h cycle at 150 USD an hour. It stands: until I-0098 is closed, a story whose chronicle tier fails this way records an instance and reruns.
- No `after`: S-0100, whose fix this story checks, is done and on main.
- 2026-12-19T07:30:10Z: moved to in-progress: rebase and resolve job S-0120-20261219T072952Z: story/S-0120's close-out after its clean rebase onto template-upgrade stopped at markdown with 1 finding; its output is in /home/alex/git/bytepunx/authstar/.flai-cache/verify/jobs/S-0120.log; its agent fixes it, closes out again, and moves it to review
- 2026-12-22T08:22:21Z: moved to validate: approved by bytepunx at 2026-12-22T08:22:14Z; flai serve pulled it into the validating lane validate, first in approval order among the eligible, the lane then holding 1 of its limit of 1 (ADR-0394)
