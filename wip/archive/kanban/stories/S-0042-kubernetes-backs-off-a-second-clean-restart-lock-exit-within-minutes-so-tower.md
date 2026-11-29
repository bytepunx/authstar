---
id: S-0042
type: story
nature: improvement
title: Kubernetes backs off a second clean restart-lock exit within minutes, so tower stays down about 10s longer
status: done
owner: bytepunx
created: 2026-11-21T17:32:44Z
updated: 2026-11-29T13:30:19Z
transitions:
  - to: ready
    at: 2026-11-29T12:11:12Z
    by: bytepunx
  - to: in-progress
    at: 2026-11-29T12:11:20Z
    by: agent-S-0042
  - to: review
    at: 2026-11-29T13:04:41Z
    by: agent-S-0042
  - to: done
    at: 2026-11-29T13:30:19Z
    by: alex
tags: [tower, herald, keep]
topics: [signet, kluster, testing]
touches: [tower/src/restart-supervisor.ts, tower/src/lib/restart-on-bundle-change.ts, tower/src/server.ts, tower/Dockerfile, tower/spec/behavior/restart-supervisor.spec.ts, tower/TESTING.md, herald/src/restart-supervisor.ts, herald/src/lib/restart-on-bundle-change.ts, herald/src/server.ts, herald/Dockerfile, herald/spec/behavior/restart-supervisor.spec.ts, herald/TESTING.md, keep/src/restart-supervisor.ts, keep/src/lib/restart-on-bundle-change.ts, keep/src/server.ts, keep/Dockerfile, keep/spec/behavior/restart-supervisor.spec.ts, keep/TESTING.md, design/adrs/README.md, integration/README.md, design/issues/I-0041-kubernetes-backs-off-a-second-clean-restart-lock-exit-within-minutes-so-tower.md, design/issues/summary.md, integration/scripts/lib.sh, tower/src/lib/restart-supervisor.ts, herald/src/lib/restart-supervisor.ts, keep/src/lib/restart-supervisor.ts, design/adrs/0117-tower-herald-and-keep-run-a-restart-supervisor-as-pid-1-that-starts-the-server.md, design/system/overview.md, design/issues/I-0062-chronicle-and-portcullis-still-exit-their-containers-on-a-signet-restart-so-the.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 3216
  priced_by: harness
  empty_wakes: 1
  turns:
    - day: 2026-11-29
      ceremony: 2
      empty_wakes: 1
      hand_edits: 3
      work: 87
  models:
    - model: claude-opus-5-5
      input: 196
      output: 48678
      cache_read: 17639530
      cache_write: 233885
      cost: 6.3733
  strategic:
    - kind: planner
      seconds: 963
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 92
          output: 19527
          cache_read: 4953084
          cache_write: 88496
          cost: 2.0895
    - kind: orchestrator
      seconds: 118
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 75
          output: 616
          cache_read: 2019064
          cache_write: 284237
          cost: 2.4936
cost_of_delay:
  inputs:
    time_lost_per_cycle: 5m
    by: flai
    at: 2026-11-21T17:32:44Z
  value: 12.5
  by: planner-S-0042
  at: 2026-11-28T00:02:40Z
forecast:
  duration: 1h30m
  delivery: 2026-11-29T23:03:00Z
  basis: "Its own forecast of 1h30m; 1st in the pull order with an in-progress limit of 2, with nothing ahead of it."
  by: flai
  at: 2026-11-29T08:21:08Z
finalized:
  by: bytepunx
  at: 2026-11-29T12:11:10Z
---
# S-0042 Kubernetes backs off a second clean restart-lock exit within minutes, so tower stays down about 10s longer

## Goal

This story remediates [I-0041](../../../design/issues/I-0041-kubernetes-backs-off-a-second-clean-restart-lock-exit-within-minutes-so-tower.md), "Kubernetes backs off a second clean restart-lock exit within minutes, so tower stays down about 10s longer". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0041 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0041 is closed with `flai issue close I-0041 --reason` saying what fixed it

## Tasks
- T-0220 Give tower a restart supervisor that starts the server again on a restart-lock exit, so the container never exits for a restart
- T-0221 Record in ADR 0115 that tower, herald, and keep run a restart supervisor that starts the server again on a restart-lock exit
- T-0222 Give herald tower's restart supervisor, so its container never exits for a restart
- T-0223 Give keep tower's restart supervisor, so its container never exits for a restart
- T-0224 Show on s-0042 that tower restarts twice for the golden path's signet changes with no container restart and no back-off
- T-0225 Close I-0041 with what fixed it: the restart supervisor in tower, herald, and keep
- T-0284 The golden path's restart wait counts a server listening again after its restart-lock line as the end of a restart, since the supervisor keeps the pod and its restart count

## Notes

Cost of delay inputs set by flai from I-0041. time_lost_per_cycle 5m: 5m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-18T08:51:25Z, 3.4 days before this story; under one cycle counts as one).

### Planning

Proposed fix, to be confirmed on the plan's thread. The cause is that each restart-lock exit ends the container. tower, herald, and keep each run `node dist/server.js` as PID 1 (`tower/Dockerfile`, `herald/Dockerfile`, `keep/Dockerfile`), and `src/server.ts` calls `process.exit(0)` after `shutDownForRestart`. The kubelet then restarts the container under the default `restartPolicy: Always`, and it backs off from the second exit within 10 minutes on. The fix adds a restart supervisor to each service, `src/restart-supervisor.ts`, compiled to `dist/restart-supervisor.js` and made the image's `CMD`.

- It spawns `dist/server.js` as a child.
- When the child exits with the restart exit code, it starts the child again at once. That code is a constant `restart-on-bundle-change.ts` exports, and the restart branch exits with it instead of 0.
- On any other exit it exits with the child's code, so a crash still reaches the kubelet and its back-off.
- It forwards SIGTERM and SIGINT to the child.

Each restart is still a fresh process with a fresh bundle fetch, as ADR-0004 requires, but the container no longer exits. A new ADR records this.

Scope is tower, herald, and keep, which share `restart-on-bundle-change.ts`. chronicle restarts inline in `chronicle/src/server.ts` and exits before it releases the lock. portcullis is Rust (`portcullis/crates/authstar-proxy/src/main.rs`). Both are proposed on the plan's thread as stories of their own.

Touches, and where each came from:

| Touch | Source |
|-------|--------|
| `tower/src/server.ts`, `tower/src/lib/restart-on-bundle-change.ts`, `tower/spec/behavior/restart-on-bundle-change.spec.ts` | layout: the restart branch and its helper and spec, as S-0038 changed them |
| `tower/src/restart-supervisor.ts`, `tower/spec/behavior/restart-supervisor.spec.ts` | layout: the new supervisor and its behavior spec |
| `tower/Dockerfile` | layout: its `CMD` starts the supervisor |
| `tower/TESTING.md` | co-change: changed with the restart files in 4 of 12 commits; its "Bounded restart-lock release" section |
| the same seven paths under `herald/` and `keep/` | layout: the same restart path, copied as S-0038 copied it |
| `design/adrs/0115-node-services-run-a-restart-supervisor-that-starts-the-server-again-on-a-restart.md`, `design/adrs/README.md` | design: the decision refines ADR-0004's "exits; the replacement process fetches the fresh bundle". 0115 is the next free number on main and on every story branch; take the next free one if it is gone |
| `integration/README.md` | design: its section "Waiting for the restarts the golden path sets off" says what the live run shows |
| `design/issues/I-0041-…md`, `design/issues/summary.md` | declared by the criteria: `flai issue close` writes both |

There are no folder touches. `flai touches suggest` listed nothing else: the rest of its co-change list was tower files that changed with `server.ts` for other reasons.

There is no `after`: the story reads no output of an open story.

Forecast: `flai forecast` gave 54m, which is 115 s per unit of size over 3 done improvement stories, times size 28. Raised to 1h30m. S-0038, the same restart path in these services proved live on kluster, took 1h14m from in-progress to review, and this story adds a new file per service and an ADR. Delivery is flai's 2026-11-29T08:43Z, 11th in the pull order, moved later by the extra 36m.

Cost of delay: 12.50 USD a week, as `flai cod` gives it from the operator's input (5m lost per 168h cycle at 150 USD an hour). It stands: I-0041 has one instance, and S-0039's waits already cover the harness.
