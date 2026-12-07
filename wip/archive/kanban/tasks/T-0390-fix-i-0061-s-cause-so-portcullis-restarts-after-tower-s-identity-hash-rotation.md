---
id: T-0390
type: task
nature: remediation
title: Fix I-0061's cause so portcullis restarts after tower's identity-hash rotation
status: done
parent: S-0083
owner: bytepunx
created: 2026-12-05T20:15:30Z
updated: 2026-12-07T21:34:27Z
transitions:
  - to: ready
    at: 2026-12-07T21:30:20Z
    by: agent-S-0083
  - to: in-progress
    at: 2026-12-07T21:30:20Z
    by: agent-S-0083
  - to: done
    at: 2026-12-07T21:34:27Z
    by: agent-S-0083
stream: S-0083
tags: [portcullis, signet]
touches: [portcullis/crates/authstar-config/src/client.rs, portcullis/crates/authstar-proxy/src/main.rs, portcullis/crates/authstar-config/Cargo.toml, portcullis/Cargo.lock, portcullis/TESTING.md, design/tech/tech-stack.md]
after: [T-0389]
usage:
  source: log
  seconds: 247
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 23
      output: 2540
      cache_read: 1306588
      cache_write: 17051
      cost: 0.4486
---
# T-0390 Fix I-0061's cause so portcullis restarts after tower's identity-hash rotation

## Work

This task waits for T-0389, which names the cause and the fix. It builds the fix that task proposes in `portcullis/TESTING.md`.

The touches are the likely place, the restart wait in `portcullis/crates/authstar-config/src/client.rs` and its caller in `portcullis/crates/authstar-proxy/src/main.rs`. For example, if a notification is lost while the watch reconnects, compare the bundle's config version and secret versions after each reconnect with those portcullis fetched at startup, and treat a difference as a change. When T-0389 places the cause elsewhere in this repository, such as tower's writes in `tower/src/lib/signet-admin.ts`, widen this task's touches with `flai touches` before changing those files. When it places the cause in signet, build only what the answer on S-0083's thread decides.

Add a test that fails without the fix where one fits: a unit test with a fake watch or lock stream for a portcullis-side cause.

## Done when

- The test reproduces the cause and passes with the fix, or the task's Notes say why no test fits.
- On the story's namespace, after tower's identity-hash rotation, portcullis logs its lock-acquired line and is restarted and Ready within 120 s.
- `cargo test`, `cargo clippy -- -D warnings`, and `flai test` on the changed files pass.

## Notes
