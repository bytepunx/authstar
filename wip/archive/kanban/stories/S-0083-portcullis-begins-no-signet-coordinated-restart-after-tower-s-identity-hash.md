---
id: S-0083
type: story
nature: remediation
title: Portcullis begins no signet-coordinated restart after tower's identity-hash rotation changes its bundle
status: done
owner: bytepunx
created: 2026-12-05T20:09:33Z
updated: 2026-12-07T22:15:29Z
transitions:
  - to: ready
    at: 2026-12-06T07:23:44Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-06T07:56:00Z
    by: agent-S-0083
  - to: review
    at: 2026-12-07T22:15:21Z
    by: agent-S-0083
  - to: done
    at: 2026-12-07T22:15:29Z
    by: bytepunx
blocked:
  - from: 2026-12-06T08:33:52Z
    until: 2026-12-06T08:39:08Z
    reason: awaiting the operator on TH-0167
  - from: 2026-12-06T08:39:58Z
    until: 2026-12-07T21:29:46Z
    reason: "waiting for a signet client-rust release that fixes acquire_lock's deadlock (I-0078); the operator chose to fix it in signet first (TH-0167)"
tags: [portcullis, signet]
topics: [signet, restart]
touches: [portcullis/crates/authstar-config/src/client.rs, portcullis/crates/authstar-proxy/src/main.rs, portcullis/TESTING.md, integration/scripts/scenario-golden-path.sh, integration/README.md, docs/operators/install.md, design/issues/I-0061-portcullis-begins-no-signet-coordinated-restart-after-tower-s-identity-hash.md, design/issues/summary.md, design/issues/I-0078-signet-client-0-6-0-s-acquire-lock-deadlocks-against-signet-it-awaits-the.md, design/tech/tech-stack.md, portcullis/Cargo.lock, portcullis/crates/authstar-config/Cargo.toml]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 4203
  estimated: true
  priced_by: estimate
  turns:
    - day: 2026-12-06
      ceremony: 1
      work: 71
    - day: 2026-12-07
      ceremony: 3
      work: 76
  models:
    - model: claude-opus-5-5
      input: 338
      output: 51895
      cache_read: 22231288
      cache_write: 360598
      cost: 9.0787
  strategic:
    - kind: orchestrator
      seconds: 85
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 49
          output: 365
          cache_read: 1454599
          cache_write: 284107
          cost: 1.8617
cost_of_delay:
  inputs:
    time_lost_per_cycle: 20m
    by: flai
    at: 2026-12-05T20:09:33Z
  value: 50
  by: planner-S-0083
  at: 2026-12-05T20:14:59Z
forecast:
  duration: 1h
  delivery: 2026-12-06T16:04:00Z
  basis: "Its own forecast of 1h; 4th in the pull order with an in-progress limit of 2, behind S-0076, S-0079, S-0081 and S-0082."
  by: flai
  at: 2026-12-06T06:32:06Z
finalized:
  by: bytepunx
  at: 2026-12-06T07:22:45Z
---
# S-0083 Portcullis begins no signet-coordinated restart after tower's identity-hash rotation changes its bundle

## Goal

This story remediates [I-0061](../../../design/issues/I-0061-portcullis-begins-no-signet-coordinated-restart-after-tower-s-identity-hash.md), "Portcullis begins no signet-coordinated restart after tower's identity-hash rotation changes its bundle". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [x] The cause I-0061 describes no longer occurs, with a test that reproduces it where one fits
- [x] I-0061 is closed with `flai issue close I-0061 --reason` saying what fixed it

## Tasks
- T-0388 Portcullis logs signet's bundle-change notice apart from taking the restart lock
- T-0389 Reproduce I-0061 live on the story's namespace and record its cause in portcullis/TESTING.md
- T-0390 Fix I-0061's cause so portcullis restarts after tower's identity-hash rotation
- T-0391 Golden-path step 6b requires portcullis's restart and the docs drop I-0061
- T-0430 Deploy and check s-0083 to show portcullis restarting under the lock, then close I-0061 and I-0078

## Notes

Cost of delay inputs set by flai from I-0061. time_lost_per_cycle 20m: 20m per occurrence × 1 occurrence ÷ 1 cycle of 168h (first reported 2026-11-29T07:37:21Z, 6.5 days before this story; under one cycle counts as one).

### Planning

What the code says about the cause, read on 2026-12-05:

- Tower writes to the scope portcullis watches. `tower/src/routes/rotate-keys.ts` pushes `tenant-<slug>-identity-hash-key-<version>` with `SyncBundle` and appends the generation with `PatchServiceConfig`, both for service `portcullis` in tower's own `SIGNET_NAMESPACE`, which the chart gives portcullis too. The secret name matches `identity_hash_key_name` in `portcullis/crates/authstar-config/src/secrets.rs`.
- Signet's server notifies the bundle watch on `PatchServiceConfig` as on `PutServiceConfig` and on every `SyncBundle` secret it stores (`server/internal/api/gitops.go`, `server/internal/gitops/sync.go` in bytepunx/signet). So the kind of write tower makes is not the cause.
- Portcullis waits through one call, `signet_client::wait_for_restart` (signet-client 0.6.0), which watches the bundle and then queues for the fleet-wide restart lock. It logs nothing until it holds the lock. I-0061's instance, with no restart-lock line, therefore cannot tell a missed notification from a wait in the lock queue.
- The causes left are: signet's event bus is in-process (`server/internal/api/bus.go`), so a write served by a signet replica other than the one portcullis's watch stream is on reaches no subscriber; a notification lost while the client reconnects its watch, since the watch sends no event on connect; or portcullis queued behind a lock another workload holds. `portcullis/TESTING.md`'s anomaly #2 already records that the live watch stream did not behave like the fakes.

Touches, all files:

| Touch | From | Why |
|-------|------|-----|
| `portcullis/crates/authstar-config/src/client.rs` | layout | wraps `signet_client::wait_for_restart`; the notice and the fix change it |
| `portcullis/crates/authstar-proxy/src/main.rs` | layout | races the server against the restart wait and logs the lock line |
| `portcullis/TESTING.md` | co-change (8%), layout | records the live restart anomaly and gets the cause |
| `integration/scripts/scenario-golden-path.sh` | design | step 6b's restart wait is not `required` because of I-0061 |
| `integration/README.md` | co-change (30%), design | documents step 6b and its settle window under I-0061 |
| `docs/operators/install.md` | design | lists I-0061 as a known issue for operators |
| `design/issues/I-0061-…-identity-hash.md` | declared by the goal | `flai issue close` closes it |
| `design/issues/summary.md` | co-change | `flai issue close` updates it |

No folder touch. The fix may land in tower (`tower/src/lib/signet-admin.ts`) rather than portcullis only if the reproduction shows tower's write never reaches signet; the task that fixes it widens its touches then. A fix that belongs in signet's server or client is outside this repository: the story's agent asks on a thread before building around it.

No `after`: the story reads no output of another open story. S-0084 also changes `portcullis/crates/authstar-proxy/src/main.rs`, to stop portcullis exiting its container on a restart; the trial merge judges that overlap.

Figures:

- Forecast 1h, up from flai's 32m. flai sizes the story at 10 (2 criteria, 8 touches) at 192 s a unit. Naming the cause takes one live kluster deploy and checks run, and proving the fix takes another, about 10m each at S-0072's pace. S-0061, the closest live restart diagnosis, took 44m of agent time.
- Cost of delay 50 USD a week, as `flai cod` gives it from the operator's input: 20m lost per 168h cycle at 150 USD an hour. Left unchanged. The input prices only the golden-path time; a rotated identity-hash key that does not reach a running portcullis until something restarts it is not priced, and that is the operator's input to change.
