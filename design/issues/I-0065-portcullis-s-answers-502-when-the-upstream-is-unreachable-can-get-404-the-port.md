---
id: I-0065
title: "portcullis's answers_502_when_the_upstream_is_unreachable can get 404: the port it frees can be taken by a parallel test's server"
class: defect
status: closed
count: 1
cost: 10m
first_reported: 2026-12-02T17:30:52Z
last_reported: 2026-12-02T17:30:52Z
updated: 2026-12-06T09:25:31Z
---

# I-0065 portcullis's answers_502_when_the_upstream_is_unreachable can get 404: the port it frees can be taken by a parallel test's server

## Description
portcullis's answers_502_when_the_upstream_is_unreachable can get 404: the port it frees can be taken by a parallel test's server

## Instances

### 2026-12-02T17:30:52Z
Story: S-0054.
S-0054's close-out at 28c63e1 stopped at the portcullis tier: crates/authstar-proxy/tests/websocket_tests.rs:435, answers_502_when_the_upstream_is_unreachable, got 404, not 502. The test binds 127.0.0.1:0, drops the listener, and uses that port as an upstream it assumes is closed. The other tests in the file bind 127.0.0.1:0 in parallel, so one can be given the freed port and answer the handshake, here with 404. S-0054 changes nothing in portcullis; the tier ran because scripts/test.sh is in its paths. The same tier passed at 2cbe1c7 on 2026-11-29. A fix: point the upstream at an address that refuses without a freed port, such as a listener kept bound that never accepts and is shut, or a reserved unroutable port, or run the test serially.

## Remediation

Story S-0085 remediates this issue, created from it at 2026-12-05T20:09:34Z.
Closed 2026-12-06T09:25:31Z: Fixed by S-0085: portcullis's three unreachable-upstream tests (answers_502_when_the_upstream_is_unreachable, upstream_unavailable_returns_502, keep_unreachable_is_502) take their upstream from common::refused_upstream() in crates/authstar-proxy/tests/common/mod.rs, a socket bound but never listening, so its port stays taken while the test runs and a connect to it is refused. No parallel test's server can be given the port any more; refused_upstream_tests.rs tests that guarantee.
