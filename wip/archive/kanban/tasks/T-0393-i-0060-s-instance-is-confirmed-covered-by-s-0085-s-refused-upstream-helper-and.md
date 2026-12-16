---
id: T-0393
type: task
nature: remediation
title: I-0060's instance is confirmed covered by S-0085's refused-upstream helper, and I-0060 is closed naming that fix
status: cancelled
parent: S-0082
owner: bytepunx
created: 2026-12-06T07:25:00Z
updated: 2026-12-07T01:35:02Z
transitions:
  - to: cancelled
    at: 2026-12-07T01:35:02Z
    by: alex
stream: S-0082
tags: [portcullis, testing]
touches: [design/issues/I-0060-portcullis-s-answers-502-when-the-upstream-is-unreachable-reuses-a-freed-port.md, design/issues/summary.md]
---
# T-0393 I-0060's instance is confirmed covered by S-0085's refused-upstream helper, and I-0060 is closed naming that fix

## Work

I-0060 records the cause I-0065 records, in the same test: `answers_502_when_the_upstream_is_unreachable` in `portcullis/crates/authstar-proxy/tests/websocket_tests.rs` used a freed port as its unreachable upstream. S-0085, which this story waits for, fixes it with a helper in `portcullis/crates/authstar-proxy/tests/common/mod.rs` and a test there that reproduces the cause. This task waits for no other task of the story.

Read S-0085's change on main. Confirm that `answers_502_when_the_upstream_is_unreachable` takes its upstream from the helper, and that the helper's test proves its port cannot be bound again and refuses a connect. Search `portcullis/crates/authstar-proxy/tests/` for any test that still binds `127.0.0.1:0`, drops the listener, and uses the freed port as an upstream it assumes is closed. If one remains, add a task to this story that moves it onto the helper, with that file as its touch, and do not close I-0060 until it is done.

Run `flai test` on `portcullis/crates/authstar-proxy/tests/websocket_tests.rs`. Then close the issue with `flai issue close I-0060 --reason`, naming S-0085, its helper, and the test that reproduces the cause.

## Done when

- `answers_502_when_the_upstream_is_unreachable` takes its upstream from S-0085's helper, and no test under `portcullis/crates/authstar-proxy/tests/` uses a freed port as an unreachable upstream.
- `flai test` on `portcullis/crates/authstar-proxy/tests/websocket_tests.rs` passes.
- I-0060 is closed, and its reason names S-0085's fix and the test that reproduces the cause.

## Notes
- 2026-12-07T01:35:02Z: moved to cancelled: S-0082 cancelled: Duplicate of S-0085, whose refused-upstream helper fixed I-0060's cause too; I-0060 closed naming it (TH-0161)
