---
id: T-0361
type: task
nature: remediation
title: portcullis/TESTING.md names the refused-upstream helper, and I-0065 is closed with what fixed it
status: done
parent: S-0085
owner: bytepunx
created: 2026-12-05T20:12:23Z
updated: 2026-12-06T09:25:33Z
transitions:
  - to: ready
    at: 2026-12-06T09:25:10Z
    by: agent-S-0085
  - to: in-progress
    at: 2026-12-06T09:25:10Z
    by: agent-S-0085
  - to: done
    at: 2026-12-06T09:25:33Z
    by: agent-S-0085
stream: S-0085
tags: [portcullis, testing, docs]
touches: [portcullis/TESTING.md, design/issues/I-0065-portcullis-s-answers-502-when-the-upstream-is-unreachable-can-get-404-the-port.md, design/issues/summary.md]
after: [T-0360]
usage:
  source: log
  seconds: 23
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 11
      output: 2099
      cache_read: 630612
      cache_write: 18667
      cost: 0.3133
---
# T-0361 portcullis/TESTING.md names the refused-upstream helper, and I-0065 is closed with what fixed it

## Work

This task waits for T-0360. The issue can be closed only once the three tests use the helper, and the counts below are read from the suite as it stands then.

In `portcullis/TESTING.md`:

- Say in a sentence where the WebSocket table's unreachable-upstream row stands that an unreachable upstream is the shared helper in `tests/common/mod.rs`. Say why: its port stays bound and refuses connections, so a parallel test cannot be given it (I-0065).
- Bring the test counts and the total up to date from `cargo test --workspace -- --list`, with T-0359's new test.

Then close the issue with `flai issue close I-0065 --reason "<what fixed it>"`, naming the helper, the three tests, and the commit. Close it through flai; never edit the issue or `design/issues/summary.md` by hand.

## Done when

- `portcullis/TESTING.md` names the helper and why it holds its port, and its counts match `cargo test --workspace -- --list`.
- `flai issue show I-0065` reports it closed with that reason, and `design/issues/summary.md` no longer lists it as open.
- `flai check --strict` and the markdown lint pass on the changed files.

## Notes
