---
id: I-0116
title: portcullis's authstar-config test a_change_made_while_the_watch_was_closed_logs_both_revisions fails intermittently, stopping a close-out of a story that does not change portcullis
class: defect
status: open
count: 1
cost: 6m
first_reported: 2026-12-18T18:22:08Z
last_reported: 2026-12-18T18:22:08Z
updated: 2026-12-18T18:22:08Z
---

# I-0116 portcullis's authstar-config test a_change_made_while_the_watch_was_closed_logs_both_revisions fails intermittently, stopping a close-out of a story that does not change portcullis

## Description
portcullis's authstar-config test a_change_made_while_the_watch_was_closed_logs_both_revisions fails intermittently, stopping a close-out of a story that does not change portcullis

## Instances

### 2026-12-18T18:22:08Z
Story: S-0137.
S-0137's second close-out (job S-0137-20261218T181642Z, head 8a55afc) stopped at the portcullis tier: client::tests::a_change_made_while_the_watch_was_closed_logs_both_revisions panicked at crates/authstar-config/src/client.rs:956 (left: 0, right: 1), 43 passed, 1 failed. The first close-out at 314062b, with the same portcullis code, passed that tier. S-0137 changes nothing under portcullis; its paths select the tier through scripts/test.sh. The test captures tracing events with a thread-local subscriber (set_default) in an async test, which may miss an event logged on another thread under host load.

## Remediation
