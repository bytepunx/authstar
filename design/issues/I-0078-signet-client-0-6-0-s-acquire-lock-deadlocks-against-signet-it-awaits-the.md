---
id: I-0078
title: "signet-client 0.6.0's acquire_lock deadlocks against signet: it awaits the AcquireRestartLock response headers before sending its first request"
class: defect
status: closed
count: 1
cost: 40m
first_reported: 2026-12-06T08:32:33Z
last_reported: 2026-12-06T08:32:33Z
updated: 2026-12-07T22:02:16Z
---

# I-0078 signet-client 0.6.0's acquire_lock deadlocks against signet: it awaits the AcquireRestartLock response headers before sending its first request

## Description
signet-client 0.6.0's acquire_lock deadlocks against signet: it awaits the AcquireRestartLock response headers before sending its first request

## Instances

### 2026-12-06T08:32:33Z
Story: S-0083.
Live on s-0083 at b82fd3a, portcullis logged `waiting for signet restart lock` at 08:27:14 and never acquired the lock. Keep, herald, and tower each acquired it at 08:30.

Cause, in signet_client::acquire_lock (client-rust/src/restart.rs, 0.6.0 and signet's main):
- it calls `client.acquire_restart_lock(ReceiverStream::new(rx)).await`, which resolves only once the response headers arrive;
- only after that does it send the first AcquireRestartLockRequest on tx;
- signet's AcquireRestartLock handler (server/internal/api/locks.go) starts with stream.Recv() and sends nothing, headers included, before that request.

So no Rust client of signet can ever take the restart lock. The fix belongs in signet's client-rust: queue the first request before awaiting the call (D-0107). In authstar it caused I-0061.

## Remediation
Closed 2026-12-07T22:02:16Z: Fixed in signet (its S-0038) and released as signet-client 0.7.2 on crates.io; S-0083 bumps portcullis to 0.7.2. Live on s-0083 at 607e6c0, portcullis logged 'restart lock acquired' 6ms after it began waiting for the lock.
