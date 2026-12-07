---
id: D-0145
title: "I-0061's cause is a deadlock in signet-client 0.6.0's acquire_lock: work around it in portcullis, and transfer the defect to signet: 2"
kind: answer
sources: [TH-0167, S-0084, S-0083]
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

So the release that fixes `acquire_lock` is signet-client 0.7.2 from crates.io; 0.7.1 does not exist there. S-0083 was unblocked: T-0390 bumps portcullis's `signet-client` to 0.7.2 and confirms its `acquire_lock` sends the first request before awaiting the call, then deploys and checks to show portcullis restarting under the lock; T-0391 makes golden-path step 6b's portcullis wait required and closes I-0061.

Source: TH-0167; S-0083; S-0084 (`wip/archive/agents/S-0084.md` § Decisions).
