---
id: D-0145
title: "I-0061's cause is a deadlock in signet-client 0.6.0's acquire_lock: work around it in portcullis, and transfer the defect to signet: 2"
kind: answer
sources: [TH-0167, S-0084]
topics: [signet, restart, integration, shell, portcullis, rust, code, all]
paths: [portcullis/crates/authstar-config/src/client.rs, portcullis/crates/authstar-proxy/src/main.rs, portcullis/TESTING.md, integration/scripts/scenario-golden-path.sh, integration/README.md, docs/operators/install.md, design/issues/I-0061-portcullis-begins-no-signet-coordinated-restart-after-tower-s-identity-hash.md, design/issues/summary.md, design/issues/I-0078-signet-client-0-6-0-s-acquire-lock-deadlocks-against-signet-it-awaits-the.md]
date: 2026-12-06
status: active
absorbed_by: ""
asked_again: []
cited: []
---

# D-0145 I-0061's cause is a deadlock in signet-client 0.6.0's acquire_lock: work around it in portcullis, and transfer the defect to signet: 2

On TH-0167, S-0083's agent found I-0061's cause live: portcullis logged `waiting for signet restart lock` and nothing after. `signet_client::acquire_lock` (signet-client 0.6.0, and the same on signet's main in `client-rust/src/restart.rs`) awaits the `AcquireRestartLock` call before it sends its first request on the stream, while signet's handler waits on `stream.Recv()` first, so each side waits for the other forever (I-0078). The Node services use a different client and are not affected.

The agent offered two options: (1) work around it in portcullis with its own lock acquisition and transfer the defect to signet, as D-0107 does; (2) fix signet-client in the signet repository first, release it, and bump portcullis's dependency, with S-0083 blocked until that release.

The operator, bytepunx, answered at 2026-12-06T08:39:07Z:

```text
2
```

So portcullis builds no workaround. The agent recorded: "S-0083 builds no workaround in portcullis. It is blocked until signet's client-rust release fixes `acquire_lock` and portcullis's `signet-client` dependency can be bumped to that release." The fix signet needs, in I-0078: queue the first `AcquireRestartLockRequest` on the channel before awaiting `acquire_restart_lock`.

At 2026-12-06T08:42:29Z the operator added:

```text
please create a remediation story in signet's project and report the story back to me
```

Until that release, portcullis begins no restart under signet's lock. S-0084 (ADR-0121) gave portcullis a restart supervisor but could not show its restart live for this reason; its narrative's Decisions: "portcullis's restart could not be shown live: its signet client never acquires the restart lock (I-0061, I-0078; S-0083 blocked on a signet release)."

The operator, bytepunx, answered TH-0167 again at 2026-12-07T21:28:39Z.

The answer:

```text
check now
```

Source: TH-0167; S-0084 (`wip/archive/agents/S-0084.md` § Decisions).
