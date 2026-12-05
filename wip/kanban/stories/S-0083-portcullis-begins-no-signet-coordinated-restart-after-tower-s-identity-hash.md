---
id: S-0083
type: story
nature: remediation
title: Portcullis begins no signet-coordinated restart after tower's identity-hash rotation changes its bundle
status: backlog
owner: bytepunx
created: 2026-12-05T20:09:33Z
updated: 2026-12-05T20:15:38Z
transitions: []
tags: [portcullis, signet]
topics: [signet, restart]
touches: [portcullis/crates/authstar-config/src/client.rs, portcullis/crates/authstar-proxy/src/main.rs, portcullis/TESTING.md, integration/scripts/scenario-golden-path.sh, integration/README.md, docs/operators/install.md, design/issues/I-0061-portcullis-begins-no-signet-coordinated-restart-after-tower-s-identity-hash.md, design/issues/summary.md]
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
      seconds: 18
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 12
          output: 66
          cache_read: 480680
          cache_write: 62232
          cost: 0.5802
draft: true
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
  delivery: 2026-12-06T07:16:00Z
  basis: "flai forecast's 32m (192 s per size unit over 9 done remediation stories, size 10) raised to 1h: two live kluster deploy-and-checks cycles, one to name the cause and one to prove the fix, add about 10m each, and S-0061, the closest live restart diagnosis, took 44m; delivery is flai's 06:48Z moved by the 28m added."
  by: planner-S-0083
  at: 2026-12-05T20:14:59Z
---
# S-0083 Portcullis begins no signet-coordinated restart after tower's identity-hash rotation changes its bundle

## Goal

This story remediates [I-0061](../../../design/issues/I-0061-portcullis-begins-no-signet-coordinated-restart-after-tower-s-identity-hash.md), "Portcullis begins no signet-coordinated restart after tower's identity-hash rotation changes its bundle". The issue recommends no solution yet: propose one from its instances before building it.

## Acceptance criteria
- [ ] The cause I-0061 describes no longer occurs, with a test that reproduces it where one fits
- [ ] I-0061 is closed with `flai issue close I-0061 --reason` saying what fixed it

## Tasks
- T-0388 Portcullis logs signet's bundle-change notice apart from taking the restart lock
- T-0389 Reproduce I-0061 live on the story's namespace and record its cause in portcullis/TESTING.md
- T-0390 Fix I-0061's cause so portcullis restarts after tower's identity-hash rotation
- T-0391 Golden-path step 6b requires portcullis's restart, the docs drop I-0061, and I-0061 is closed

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
