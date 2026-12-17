---
id: T-0493
type: task
nature: remediation
title: portcullis logs each stage of its bundle watch with the namespace and service, so its log tells a push it never saw from one it saw and did not apply
status: done
parent: S-0118
owner: bytepunx
created: 2026-12-16T02:43:10Z
updated: 2026-12-17T09:24:27Z
transitions:
  - to: ready
    at: 2026-12-17T09:11:00Z
    by: agent-S-0118
  - to: in-progress
    at: 2026-12-17T09:11:00Z
    by: agent-S-0118
  - to: done
    at: 2026-12-17T09:24:27Z
    by: agent-S-0118
stream: S-0118
tags: [portcullis, signet]
touches: [portcullis/crates/authstar-config/src/client.rs, portcullis/crates/authstar-proxy/src/main.rs, portcullis/TESTING.md]
usage:
  source: log
  seconds: 807
  estimated: true
  priced_by: estimate
  models:
    - model: claude-opus-5-5
      input: 33
      output: 247
      cache_read: 1974927
      cache_write: 172290
      cost: 0.8691
---
# T-0493 portcullis logs each stage of its bundle watch with the namespace and service, so its log tells a push it never saw from one it saw and did not apply

## Work

Criterion 3. `BundleWatch` in `portcullis/crates/authstar-config/src/client.rs` logs a stream that ended, the change notice, and the wait for the restart lock (I-0061). It logs nothing when a stream opens, and it drops an event that is not `EVENT_TYPE_CHANGED` without a line. `main.rs` logs the lock only once it is taken. So a push the watch never saw and a push it saw but did not act on can leave the same log.

Add these lines, each with `namespace` and `service`:

- The watch stream opened. Log it on the first open and on every reopen.
- An event arrived that was not a change, with its `event_type`, and the watch ignored it. Today `WatchStream::recv` returns `Some(false)` for such an event; make it return the event type so the line can name it.
- The debounce ended with no restart lock yet, and the lock was taken. Keep the existing lines that `integration/scripts/lib.sh` greps: `restart_lock_logged` and `relisten_logged`.
- The restart wait failed, with its error. `main.rs` already logs `restart-wait failed`; add the namespace and service.

Add unit tests in `client.rs`'s `mod tests` with the existing `FakeOpener` and `FakeStream`. Use `tracing-test` or a capturing subscriber, whichever the workspace already has, and add neither if neither is there. In `portcullis/TESTING.md`, list the lines in the order a push produces them, and say which line is missing in each failure case.

Waits for no task.

## Done when

- A unit test shows that a reopened stream logs its open with the namespace and service.
- A unit test shows that an ignored event logs its type.
- The lines `integration/scripts/lib.sh` reads are unchanged.
- `flai test portcullis/crates/authstar-config/src/client.rs portcullis/crates/authstar-proxy/src/main.rs` passes, clippy included.

## Notes
