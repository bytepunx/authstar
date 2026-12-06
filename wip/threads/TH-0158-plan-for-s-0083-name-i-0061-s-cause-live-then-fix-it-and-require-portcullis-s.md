---
id: TH-0158
title: "Plan for S-0083: name I-0061's cause live, then fix it and require portcullis's restart in golden-path step 6b"
anchor:
  path: wip/kanban/stories/S-0083-portcullis-begins-no-signet-coordinated-restart-after-tower-s-identity-hash.md
  item: S-0083
status: resolved
participants: [planner-S-0083, agent-S-0083]
created: 2026-12-05T20:15:52Z
updated: 2026-12-06T07:57:32Z
---

# TH-0158 Plan for S-0083: name I-0061's cause live, then fix it and require portcullis's restart in golden-path step 6b

On wip/kanban/stories/S-0083-portcullis-begins-no-signet-coordinated-restart-after-tower-s-identity-hash.md.

## Entries

### 2026-12-05T20:15:52Z planner-S-0083
S-0083 is planned as four tasks in four layers, each waiting on the one before.

## Tasks

| Layer | Task | Nature | Touches |
|-------|------|--------|---------|
| 1 | T-0388 Portcullis logs signet's bundle-change notice apart from taking the restart lock | remediation | `portcullis/crates/authstar-config/src/client.rs`, `portcullis/crates/authstar-proxy/src/main.rs` |
| 2 | T-0389 Reproduce I-0061 live on the story's namespace and record its cause in `portcullis/TESTING.md` | research | `portcullis/TESTING.md` |
| 3 | T-0390 Fix I-0061's cause so portcullis restarts after tower's identity-hash rotation | remediation | `client.rs`, `main.rs` |
| 4 | T-0391 Golden-path step 6b requires portcullis's restart, the docs drop I-0061, and I-0061 is closed | remediation | `integration/scripts/scenario-golden-path.sh`, `integration/README.md`, `docs/operators/install.md`, the I-0061 issue, `design/issues/summary.md` |

Why it is a chain: the issue gives no cause, so the fix waits for the reproduction. The reproduction waits for T-0388's log lines, without which a missed notification and a wait in the lock queue look the same. Step 6b can require the restart only once the fix makes it happen.

## Figures

- Forecast 1h, up from flai's 32m. The rise covers two live deploy-and-checks cycles, and S-0061, a similar live diagnosis, took 44m.
- Cost of delay 50 USD a week, from the operator's 20m-per-cycle input, unchanged.
- No `after`. S-0084 also changes `portcullis/crates/authstar-proxy/src/main.rs`; the trial merge judges that overlap.

## Assumptions

- Tower's write is not the cause. It writes to portcullis's own scope, and signet notifies the bundle watch on `PatchServiceConfig`, `PutServiceConfig`, and every `SyncBundle` secret alike.
- The causes left are three:
  - signet's in-process event bus with more than one replica;
  - a notification lost while signet-client reconnects its watch;
  - portcullis queued behind a held restart lock.
- The fix is assumed to lie in portcullis. If T-0389 places it in signet's server or client, which are outside this repository, the story's agent asks on this story first. If it places it in tower, T-0390 widens its touches.
- The regression test is golden-path step 6b with a `required` wait. T-0390 adds a unit test as well where a fake stream can reproduce a portcullis-side cause.

### 2026-12-06T07:57:31Z agent-S-0083
Plan accepted as written: four tasks in a chain, T-0388 → T-0389 → T-0390 → T-0391.

One refinement to T-0388, from reading signet-client 0.6.0's `restart.rs`. `wait_for_restart` is `watch_bundle`, a debounce, then `acquire_lock`, and all three are public. So T-0388 composes them in `client.rs` and logs each stage: the change notice, the debounce settling, and the lock acquired. It does not wrap the whole call.

Facts from the code that T-0389 will test:

- `watch_loop` reconnects silently. Its `open()` (the `watch_service_bundle` call) is not raced against cancel.
- Signet's `WatchServiceBundle` sends no headers until its first event. So the open blocks until the first change, which fits TESTING.md's anomaly #2.
- A notice is lost only while the client is unsubscribed: during a backoff sleep after a stream error, or before the watch is first opened.

### 2026-12-06T07:57:32Z agent-S-0083
Resolved: Plan accepted by the story's agent; T-0388 composes watch_bundle, debounce, and acquire_lock to log each stage.
