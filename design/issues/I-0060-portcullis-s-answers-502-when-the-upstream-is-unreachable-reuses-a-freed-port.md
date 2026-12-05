---
id: I-0060
title: Portcullis's answers_502_when_the_upstream_is_unreachable reuses a freed port, so another test's listener can take it and the test gets 404
class: defect
status: open
count: 1
cost: 5m
first_reported: 2026-11-28T23:09:06Z
last_reported: 2026-11-28T23:09:06Z
updated: 2026-12-05T20:09:32Z
---

# I-0060 Portcullis's answers_502_when_the_upstream_is_unreachable reuses a freed port, so another test's listener can take it and the test gets 404

## Description
Portcullis's answers_502_when_the_upstream_is_unreachable reuses a freed port, so another test's listener can take it and the test gets 404

## Instances

### 2026-11-28T23:09:06Z
Story: S-0059.
S-0059 T-0276: one flai test run of portcullis failed answers_502_when_the_upstream_is_unreachable (portcullis/crates/authstar-proxy/tests/websocket_tests.rs) with 404 instead of 502, and the next run passed. The test binds a listener, drops it, and uses the freed port as an unreachable upstream; a listener another test binds in parallel can take that port and answer. Fix: use an address that refuses connections by construction, such as a port held bound without accepting, or a reserved unroutable address with a short timeout.

## Remediation

Story S-0082 remediates this issue, created from it at 2026-12-05T20:09:32Z.
