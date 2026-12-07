---
id: S-0084
type: story
nature: improvement
title: chronicle and portcullis still exit their containers on a signet restart, so the kubelet can back off a second one within minutes
status: done
owner: bytepunx
created: 2026-12-05T20:09:33Z
updated: 2026-12-07T00:29:32Z
transitions:
  - to: ready
    at: 2026-12-06T07:23:47Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-06T08:08:06Z
    by: agent-S-0084
  - to: review
    at: 2026-12-06T09:17:49Z
    by: agent-S-0084
  - to: done
    at: 2026-12-07T00:29:32Z
    by: bytepunx
tags: [chronicle, portcullis]
topics: [signet, kluster, testing]
touches: [design/adrs/README.md, chronicle/src/lib/restart-on-bundle-change.ts, chronicle/src/lib/restart-supervisor.ts, chronicle/src/restart-supervisor.ts, chronicle/src/server.ts, chronicle/Dockerfile, chronicle/spec/behavior/restart-on-bundle-change.spec.ts, chronicle/spec/behavior/restart-supervisor.spec.ts, chronicle/TESTING.md, portcullis/crates/authstar-supervisor/Cargo.toml, portcullis/crates/authstar-supervisor/src/lib.rs, portcullis/crates/authstar-supervisor/src/main.rs, portcullis/crates/authstar-supervisor/tests/supervisor_tests.rs, portcullis/Cargo.toml, portcullis/Cargo.lock, design/tech/tech-stack.md, portcullis/crates/authstar-proxy/src/main.rs, portcullis/Dockerfile, portcullis/TESTING.md, portcullis/README.md, integration/scripts/lib.sh, integration/README.md, docs/operators/install.md, design/system/overview.md, design/issues/I-0062-chronicle-and-portcullis-still-exit-their-containers-on-a-signet-restart-so-the.md, design/issues/summary.md, design/adrs/0121-chronicle-and-portcullis-run-a-restart-supervisor-as-pid-1-too-so-neither.md]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 4197
  priced_by: harness
  turns:
    - day: 2026-12-06
      ceremony: 2
      work: 145
  models:
    - model: claude-haiku-5-5
      input: 10
      output: 4598
      cache_read: 178270
      cache_write: 73349
      cost: 0.0133
    - model: claude-opus-5-5
      input: 368
      output: 72101
      cache_read: 35018010
      cache_write: 305619
      cost: 10.7367
  strategic:
    - kind: planner
      seconds: 17
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 14
          output: 3803
          cache_read: 748528
          cache_write: 22709
          cost: 0.4367
    - kind: orchestrator
      seconds: 54
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 43
          output: 284
          cache_read: 1462959
          cache_write: 251509
          cost: 1.8324
cost_of_delay:
  inputs:
    time_lost_per_cycle: 5m
    by: flai
    at: 2026-12-05T20:09:33Z
  value: 12.5
  by: planner-S-0084
  at: 2026-12-05T20:15:12Z
forecast:
  duration: 1h30m
  delivery: 2026-12-06T22:50:00Z
  basis: "Its own forecast of 1h30m; 1st in the pull order with an in-progress limit of 2, behind S-0083."
  by: flai
  at: 2026-12-06T08:08:01Z
finalized:
  by: bytepunx
  at: 2026-12-06T07:22:47Z
---
# S-0084 chronicle and portcullis still exit their containers on a signet restart, so the kubelet can back off a second one within minutes

## Goal

This story remediates [I-0062](../../../design/issues/I-0062-chronicle-and-portcullis-still-exit-their-containers-on-a-signet-restart-so-the.md), "chronicle and portcullis still exit their containers on a signet restart, so the kubelet can back off a second one within minutes". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0062 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0062 is closed with `flai issue close I-0062 --reason` saying what fixed it

## Tasks
- T-0372 Record in an ADR that chronicle and portcullis run a restart supervisor as PID 1 too
- T-0373 Run chronicle under a restart supervisor and release its restart lock before the server exits
- T-0375 Add the authstar-supervisor crate, whose portcullis-supervisor binary starts portcullis again on a restart exit
- T-0377 Make portcullis exit 75 on a restart and run it under portcullis-supervisor in its image
- T-0379 Prove on kluster that portcullis's signet restart keeps its container, and update the restart wait's description
- T-0382 Update the operator and system docs for chronicle's and portcullis's supervisors, and close I-0062

## Notes

Cost of delay inputs set by flai from I-0062. time_lost_per_cycle 5m: 5m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-29T12:58:39Z, 6.3 days before this story; under one cycle counts as one).

### Planning

Proposed fix: extend [ADR-0117](../../../design/adrs/0117-tower-herald-and-keep-run-a-restart-supervisor-as-pid-1-that-starts-the-server.md)'s restart supervisor to chronicle and portcullis. chronicle gets a copy of the Node supervisor. portcullis gets a new tokio-based crate, `authstar-supervisor`, whose `portcullis-supervisor` binary becomes the image's entrypoint. A new ADR records this, because ADR-0117 is accepted and names both services as outside its decision. chronicle also never releases its restart lock today: in `chronicle/src/server.ts`, `shutdown` calls `process.exit(0)` before `lock.release()`. T-0373 fixes that with D-0062's bounded release.

Touches, by source:

| Touch | Source |
| --- | --- |
| `design/adrs/0121-chronicle-and-portcullis-run-a-restart-supervisor-as-pid-1-too.md`, `design/adrs/README.md` | design: the goal asks for the fix to be proposed first. The number and slug are predicted, because S-0077 predicts 0120. `flai adr new` sets them. |
| `chronicle/src/lib/restart-on-bundle-change.ts`, `chronicle/src/lib/restart-supervisor.ts`, `chronicle/src/restart-supervisor.ts`, `chronicle/spec/behavior/restart-on-bundle-change.spec.ts`, `chronicle/spec/behavior/restart-supervisor.spec.ts`, `chronicle/TESTING.md` | layout: the files S-0042 added to each Node service |
| `chronicle/src/server.ts`, `chronicle/Dockerfile` | design: I-0062's instance and the Dockerfile's `CMD` |
| `portcullis/crates/authstar-supervisor/Cargo.toml`, `portcullis/crates/authstar-supervisor/src/lib.rs`, `portcullis/crates/authstar-supervisor/src/main.rs`, `portcullis/crates/authstar-supervisor/tests/supervisor_tests.rs`, `portcullis/Cargo.toml`, `portcullis/Cargo.lock` | layout: a new workspace member, because the distroless image has no Node and no shell |
| `portcullis/crates/authstar-proxy/src/main.rs`, `portcullis/Dockerfile` | design: I-0062's instance and the image's `ENTRYPOINT` |
| `portcullis/TESTING.md`, `portcullis/README.md` | layout: they describe portcullis's restart-lock behaviour |
| `design/tech/tech-stack.md` | co-change: changed 7 times with these paths, and it names portcullis's crates |
| `integration/scripts/lib.sh`, `integration/README.md` | design: the restart wait ends portcullis's wait on a changed restart count, which a supervisor never changes |
| `docs/operators/install.md`, `design/system/overview.md` | design: they say portcullis's container exits on a restart, and list I-0062 |
| `design/issues/I-0062-chronicle-and-portcullis-still-exit-their-containers-on-a-signet-restart-so-the.md`, `design/issues/summary.md` | declared by the criteria: the close |

`flai touches suggest` also listed `integration/scripts/scenario-golden-path.sh` (15 co-changes). It is left out, because its calls to `wait_for_signet_restart` stay as they are.

- No folder touch is kept.
- There is no `after`, because the story reads no other open story's output.
- S-0083 (portcullis begins no restart after the identity-hash rotation) may also change `portcullis/crates/authstar-proxy/src/main.rs`. A trial merge judges that overlap.

Forecast: `flai forecast` gave 52m, which is 111 s per unit of size over 10 improvement stories, times size 28. It is raised to 1h30m. S-0042 built the same supervisor for three Node services and took 54m of agent time. This story also adds a Rust crate, a portcullis image rebuild through cargo-chef, and a kluster deploy and checks run as proof. The delivery is flai's 2026-12-06T04:51Z, moved 38m later to match.

Cost of delay: `flai cod` gives 12.50 USD a week, from the operator's input of 5m lost per 168h cycle at 150 USD an hour. It stands. I-0062's cost is I-0041's estimate and has not been measured.
