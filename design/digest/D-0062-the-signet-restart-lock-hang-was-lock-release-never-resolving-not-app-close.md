---
id: D-0062
title: "The signet restart-lock hang was Lock.release() never resolving, not app.close(): tower, herald, and keep bound the release at 2s and exit, which frees the lock (I-0029, fixed by S-0038)"
kind: cause
sources: [I-0029, S-0038, TH-0076, I-0039, I-0041, T-0179, I-0031, S-0040, S-0042, I-0062, S-0084]
topics: [signet, tower, herald, keep, chronicle, portcullis, node, kluster, testing]
paths: [tower/src/lib/restart-on-bundle-change.ts, herald/src/lib/restart-on-bundle-change.ts, keep/src/lib/restart-on-bundle-change.ts, chronicle/src/lib/restart-on-bundle-change.ts, tower/src/server.ts, tower/TESTING.md, design/issues/I-0029-services-hang-25s-after-taking-signet-s-restart-lock-so-the-golden-path-fails.md, design/issues/I-0039-signet-never-ends-a-restart-lock-stream-the-client-half-closes-so-the-node.md, design/issues/I-0031-tower-stays-down-for-about-27-seconds-after-taking-its-signet-restart-lock-app.md, design/issues/I-0041-kubernetes-backs-off-a-second-clean-restart-lock-exit-within-minutes-so-tower.md, design/issues/I-0062-chronicle-and-portcullis-still-exit-their-containers-on-a-signet-restart-so-the.md, design/adrs/0117-tower-herald-and-keep-run-a-restart-supervisor-as-pid-1-that-starts-the-server.md, design/adrs/0121-chronicle-and-portcullis-run-a-restart-supervisor-as-pid-1-too-so-neither.md]
date: 2026-11-18
status: active
absorbed_by: ""
asked_again: []
cited: [S-0042, S-0084, T-0372, T-0373, TH-0156]
---

# D-0062 The signet restart-lock hang was Lock.release() never resolving, not app.close(): tower, herald, and keep bound the release at 2s and exit, which frees the lock (I-0029, fixed by S-0038)

Services stayed down about 25s after taking signet's restart lock on a bundle change (I-0029). S-0038 found the hang in `await lock.release()`, not in `app.close()` as I-0031 guessed. Its narrative's Decisions: "signet's `holdLock` selects only on `ctx.Done()` and heartbeats, so a half-close never ends the stream, and signet-client 0.9.0's `Lock.release()` awaits `recvDone` forever." Fastify 5 closes idle connections by default, and a SIGTERM in the window exits in about 1s through the settled `closeOnce()`. The upstream defect is recorded as I-0039. Signet and signet-client are other repositories, so S-0038 did not change them.

The fix: `shutDownForRestart` in each service's `src/lib/restart-on-bundle-change.ts` closes the app, then races `lock.release()` against a 2s timeout (`RESTART_LOCK_RELEASE_TIMEOUT_MS`), and `server.ts` exits. In the narrative's words: "the exit closes the gRPC connection, the RPC's context is cancelled, and `holdLock`'s deferred Release frees the lock at once." It adds no grace on `app.close()` and no final exit deadline, since nothing showed either step hanging. Tower, herald, and keep each keep their own copy of the module and its behavior spec, as with `tower-tls.ts` (ADR-0113). `tower/TESTING.md` § Bounded restart-lock release describes it.

Chronicle and portcullis were left alone at first (T-0179 cancelled). Chronicle called `process.exit(0)` before `lock.release()`, so it never waited, and the exit freed the lock. Portcullis's Rust client drops the stream after `close_send()`. On TH-0076 the operator, alex, accepted the plan with T-0174's finding (lock.release(), I-0039) and asked for no ADR.

I-0031, recorded on `story/S-0014`, is the same defect, about 27 seconds in tower. Its recorded fix: "Duplicate of I-0029, which S-0038 fixed and closed: tower's restart path no longer hangs after its signet restart lock (operator on TH-0063, 2026-11-18)."

Live on s-0038, tower and herald exited 0 2s after taking the lock, with no liveness kill. A second clean restart within minutes then left tower down about 10s longer, from the kubelet's restart back-off (I-0041). S-0042 (accepted 2026-11-29) fixed that with a restart supervisor as PID 1 in tower, herald, and keep, which ADR-0117 records: the server's restart branch exits 75 and the supervisor starts it again, so the container never exits for a restart. The bounded release above stays: the supervisor starts the server again only once it has exited. S-0042 left chronicle's and portcullis's back-off as I-0062.

S-0084 (accepted 2026-12-07) fixed I-0062 as ADR-0121 records: chronicle and portcullis run a restart supervisor as PID 1 too. Chronicle now has its own copy of the module and releases the lock with the same 2s bound before it exits 75. Its narrative's Decisions: "Chronicle's lock: D-0062 says the exit frees it at once; the bounded release is added for parity, not as a leak fix." Portcullis's lock is a different defect: its signet client never acquires the lock at all (I-0078, D-0145).

A new Node service that takes signet's restart lock should copy this module. Until signet fixes the half-close, it should not await `lock.release()` unbounded.

On 2026-11-29 I-0039 was closed and its remediation story here, S-0040, cancelled: "Transferred to the signet project on 2026-11-29 as its I-0018, with draft story S-0036 there ... The defect is in signet, so it is fixed there, not here; authstar's services bound the release at 2s meanwhile (S-0038)" (D-0107).

Source: I-0029, S-0038, TH-0076, I-0039 (its closing reason), I-0041 (its fix), T-0179, I-0031, S-0040, S-0042 (`wip/archive/agents/S-0042.md` § Decisions), I-0062 (its fix), S-0084 (`wip/archive/agents/S-0084.md` § Decisions).
