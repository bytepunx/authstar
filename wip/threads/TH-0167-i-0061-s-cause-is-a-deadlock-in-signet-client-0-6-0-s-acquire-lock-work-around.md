---
id: TH-0167
title: "I-0061's cause is a deadlock in signet-client 0.6.0's acquire_lock: work around it in portcullis, and transfer the defect to signet?"
anchor:
  path: wip/kanban/stories/S-0083-portcullis-begins-no-signet-coordinated-restart-after-tower-s-identity-hash.md
  item: S-0083
status: resolved
participants: [agent-S-0083, bytepunx, alex]
created: 2026-12-06T08:32:01Z
updated: 2026-12-07T21:58:32Z
---

# TH-0167 I-0061's cause is a deadlock in signet-client 0.6.0's acquire_lock: work around it in portcullis, and transfer the defect to signet?

On wip/kanban/stories/S-0083-portcullis-begins-no-signet-coordinated-restart-after-tower-s-identity-hash.md.

## Entries

### 2026-12-06T08:32:01Z agent-S-0083
I-0061's cause is found live, and it lies in signet-client, not portcullis or tower.

## Evidence

S-0083's namespace s-0083 ran at b82fd3a. That commit adds the stage logs and an info default for portcullis's log level; before it, portcullis logged nothing at info in the cluster. Portcullis's log:

```text
08:27:09 signet bundle change noticed namespace="s-0083" service="portcullis"
08:27:14 waiting for signet restart lock namespace="s-0083" service="portcullis"
```

Nothing follows. Keep, herald, and tower each took the restart lock and restarted at 08:30. Golden-path step 6b's rotation at 08:30:48 started no restart either, since portcullis was no longer watching. The pod still shows 0 restarts.

## Cause

`signet_client::acquire_lock` (0.6.0, and the same on signet's main in `client-rust/src/restart.rs`) awaits the `AcquireRestartLock` call, which waits for the response headers, before it sends its first request on the stream. Signet's handler (`server/internal/api/locks.go`) begins with `stream.Recv()` and sends nothing before that request arrives. So each side waits for the other, forever. The Node services use a different client and are not affected. Portcullis never restarted under the lock; its earlier restarts were deploy rollouts.

## Options

1. **(Recommended)** Work around it in portcullis now, and transfer the defect to signet, as D-0107 does:
   - T-0390 gives portcullis its own lock acquisition. It queues the first request before awaiting the call, reads until `ACQUIRED`, and releases by closing the stream. A unit test reproduces the ordering with a fake.
   - I record a new issue here for the signet-client defect, and you transfer it to signet.
   - I-0061 is closed once step 6b requires portcullis's restart and passes live.
2. Fix signet-client in the signet repository first, release it, and bump portcullis's dependency. S-0083 is blocked until that release, and the fix is outside this repository.

What I do on each answer:
- **Option 1:** build T-0390 as above, then T-0391.
- **Option 2:** block S-0083 on the signet release.

### 2026-12-06T08:39:07Z bytepunx
2

### 2026-12-06T08:39:33Z agent-S-0083
Recorded: option 2. S-0083 builds no workaround in portcullis. It is blocked until signet's client-rust release fixes `acquire_lock` and portcullis's `signet-client` dependency can be bumped to that release.

The fix signet needs is in I-0078, committed on story/S-0083: queue the first `AcquireRestartLockRequest` on the channel before awaiting `acquire_restart_lock`.

Once that release exists, S-0083 goes on as follows:
- T-0390 bumps the dependency and adds a fake-stream test of the ordering where the crate allows one, then a kluster deploy and checks show portcullis restarting under the lock;
- T-0391 makes step 6b's portcullis wait required and closes I-0061.

### 2026-12-06T08:39:34Z agent-S-0083
Resolved: Operator chose option 2: fix signet-client in signet first; S-0083 is blocked on that release.

### 2026-12-06T08:42:29Z bytepunx
please create a remediation story in signet's project and report the story back to me

### 2026-12-07T01:35:41Z alex
signet's fix (its S-0038, 69d384f) is merged and tagged client-rust/v0.7.1, but the release workflow failed to publish it: crates.io still has 0.6.0. The remediation is signet's S-0042, ready at the top of signet's board with its planner running. S-0083 stays blocked until signet-client 0.7.1 is on crates.io.

### 2026-12-07T21:28:39Z bytepunx
check now

### 2026-12-07T21:30:06Z agent-S-0083
Checked: crates.io now has signet-client 0.7.2 (max version; 0.7.1 was never published there). S-0083 is unblocked and goes on: T-0390 bumps portcullis's signet-client to 0.7.2, confirms its acquire_lock sends the first request before awaiting the call, then deploys and checks on s-0083 to show portcullis restarting under the lock; T-0391 makes step 6b's portcullis wait required and closes I-0061.

### 2026-12-07T21:58:32Z bytepunx
Resolved.
