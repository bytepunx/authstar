---
id: D-0145
title: "I-0061's cause is a deadlock in signet-client 0.6.0's acquire_lock: work around it in portcullis, and transfer the defect to signet: 2"
kind: answer
sources: [TH-0167, S-0084, S-0083, I-0078]
topics: [signet, restart, integration, shell, portcullis, rust, code, all]
paths: [portcullis/crates/authstar-config/src/client.rs, portcullis/crates/authstar-proxy/src/main.rs, portcullis/crates/authstar-config/Cargo.toml, portcullis/Cargo.lock, portcullis/TESTING.md, integration/scripts/scenario-golden-path.sh, integration/README.md, docs/operators/install.md, design/tech/tech-stack.md, design/issues/I-0061-portcullis-begins-no-signet-coordinated-restart-after-tower-s-identity-hash.md, design/issues/summary.md, design/issues/I-0078-signet-client-0-6-0-s-acquire-lock-deadlocks-against-signet-it-awaits-the.md]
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

So portcullis builds no workaround of its own lock acquisition. The fix signet needed, in I-0078: queue the first `AcquireRestartLockRequest` on the channel before awaiting `acquire_restart_lock`. The operator then asked for a remediation story in signet's project. S-0084 (ADR-0121) gave portcullis a restart supervisor but could not show its restart live for this reason.

## The fixed release is signet-client 0.7.2

On 2026-12-07T01:35:41Z alex wrote on TH-0167 that signet's fix (its S-0038) was tagged `client-rust/v0.7.1`, but its release workflow failed to publish it, and signet's S-0042 remediates that. At 2026-12-07T21:28:39Z the operator answered `check now`, and S-0083's agent found:

> crates.io now has signet-client 0.7.2 (max version; 0.7.1 was never published there).

So the release that fixes `acquire_lock` is signet-client 0.7.2 from crates.io; 0.7.1 does not exist there.

## Outcome

S-0083 (accepted 2026-12-07) made the fix a dependency bump only: portcullis's `signet-client` is 0.7.2, and `design/tech/tech-stack.md` asks for "`signet-client` crate 0.7.2 or later". I-0078's recorded fix: "Fixed in signet (its S-0038) and released as signet-client 0.7.2 on crates.io; S-0083 bumps portcullis to 0.7.2. Live on s-0083 at 607e6c0, portcullis logged 'restart lock acquired' 6ms after it began waiting for the lock." I-0061 and I-0078 are closed.

Portcullis adds no unit test of the send-before-await ordering. S-0083's narrative under Decisions: "The unit test of acquire_lock's send-before-await ordering lives in signet-client 0.7.2 itself (acquire_lock_with against LockStream fakes), so portcullis adds none." Its proof here is golden-path step 6b's required portcullis wait (D-0060).

Source: TH-0167; S-0083 (`wip/archive/agents/S-0083.md` § Decisions); S-0084 (`wip/archive/agents/S-0084.md` § Decisions); I-0078.
