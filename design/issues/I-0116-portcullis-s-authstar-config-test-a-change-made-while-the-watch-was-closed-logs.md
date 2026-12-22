---
id: I-0116
title: portcullis's authstar-config test a_change_made_while_the_watch_was_closed_logs_both_revisions fails intermittently, stopping a close-out of a story that does not change portcullis
class: defect
status: open
count: 5
cost: 7m
first_reported: 2026-12-18T18:22:08Z
last_reported: 2026-12-22T12:36:52Z
updated: 2026-12-22T12:36:52Z
---

# I-0116 portcullis's authstar-config test a_change_made_while_the_watch_was_closed_logs_both_revisions fails intermittently, stopping a close-out of a story that does not change portcullis

## Description
portcullis's authstar-config test a_change_made_while_the_watch_was_closed_logs_both_revisions fails intermittently, stopping a close-out of a story that does not change portcullis

## Instances

### 2026-12-18T18:22:08Z
Story: S-0137.
S-0137's second close-out (job S-0137-20261218T181642Z, head 8a55afc) stopped at the portcullis tier: client::tests::a_change_made_while_the_watch_was_closed_logs_both_revisions panicked at crates/authstar-config/src/client.rs:956 (left: 0, right: 1), 43 passed, 1 failed. The first close-out at 314062b, with the same portcullis code, passed that tier. S-0137 changes nothing under portcullis; its paths select the tier through scripts/test.sh. The test captures tracing events with a thread-local subscriber (set_default) in an async test, which may miss an event logged on another thread under host load.

### 2026-12-22T08:28:56Z
Story: S-0137.
S-0137's close-out job S-0137-20261222T082356Z, at head f60445f after a clean rebase onto main, stopped at the portcullis tier on the same test: client.rs:950, assertion failed with an empty capture ([]), left 0, right 1; 43 passed, 1 failed. S-0137 changes nothing under portcullis.

### 2026-12-22T12:24:45Z
Story: S-0145.
S-0145's close-out (job S-0145-20261222T121832Z, at 2e1bcdd2) stopped at the portcullis tier on this test (client.rs:956, left 0, right 1), during a full run while other stories' tiers loaded the host. S-0145 changes nothing in portcullis. Run alone ten times, it passed every time. The close-out was asked for again.

### 2026-12-22T12:25:49Z
Story: S-0114.
S-0114's close-out job S-0114-20261222T122045Z, at 1afac73, stopped at the portcullis tier. client::tests::a_change_made_while_the_watch_was_closed_logs_both_revisions panicked at crates/authstar-config/src/client.rs:950 with "left: 0, right: 1": no log line was captured. 43 other tests passed. S-0114 changes no portcullis file; the tier ran only because S-0114 changes scripts/test.sh. Asked for the close-out again.

### 2026-12-22T12:36:52Z
Story: S-0145.
S-0145's third close-out (job S-0145-20261222T123301Z, at 4807de58) stopped on the same test, at client.rs:950 with an empty capture: 2 of S-0145's 3 close-outs. Likely cause: tracing caches each callsite's Interest process-wide. When a test running in parallel on another thread first hits the callsite while that thread's default dispatcher is none, the callsite is cached as never-interested, and this test's thread-local set_default subscriber never sees the event. A remedy would be to rebuild the interest cache (tracing_core::callsite::rebuild_interest_cache) after set_default, or to run the log-capturing tests serially or with a global capture.

## Remediation
