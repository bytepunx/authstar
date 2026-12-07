---
id: T-0388
type: task
nature: remediation
title: Portcullis logs signet's bundle-change notice apart from taking the restart lock
status: done
parent: S-0083
owner: bytepunx
created: 2026-12-05T20:15:15Z
updated: 2026-12-06T08:03:23Z
transitions:
  - to: ready
    at: 2026-12-06T07:57:50Z
    by: agent-S-0083
  - to: in-progress
    at: 2026-12-06T07:57:50Z
    by: agent-S-0083
  - to: done
    at: 2026-12-06T08:03:23Z
    by: agent-S-0083
stream: S-0083
tags: [portcullis, signet]
touches: [portcullis/crates/authstar-config/src/client.rs]
usage:
  source: log
  seconds: 333
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 19
      output: 5428
      cache_read: 1458585
      cache_write: 25466
      cost: 0.5972
---
# T-0388 Portcullis logs signet's bundle-change notice apart from taking the restart lock

## Work

I-0061's instance found no restart-lock line in portcullis's log after tower's identity-hash rotation. Portcullis waits through one call, `signet_client::wait_for_restart` (signet-client 0.6.0), wrapped in `SignetSource::wait_for_restart` in `portcullis/crates/authstar-config/src/client.rs`. That call watches the bundle, debounces, and then queues for the restart lock, and it logs nothing until it holds the lock. So a notification signet never delivered and a wait in the lock queue look the same. This task makes them differ. It waits for nothing.

In `client.rs`, build the wait from signet-client's own primitives, `watch_bundle` and `acquire_lock`. Keep `wait_for_restart`'s behaviour: the first notification, then the debounce reset by each further one, then the lock with the same TTL. Keep cancellation, and keep the error when the watch stops. Log at info:

- `signet bundle change noticed` on the first notification, with the namespace and service.
- `waiting for signet restart lock` when the debounce ends and the lock is requested.

Leave the line `bundle changed and restart lock acquired` in `portcullis/crates/authstar-proxy/src/main.rs` as it is, since `integration/scripts/lib.sh` greps for it. Change `main.rs` only if the wrapper's signature has to change.

## Done when

- Portcullis logs the two new lines, in that order, before the existing lock-acquired line, and a unit test drives the debounce and cancellation paths of the new wait where signet-client's types allow a fake.
- `cargo test`, `cargo clippy -- -D warnings`, and `flai test` on the two files pass for the portcullis workspace.

## Notes
