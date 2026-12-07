---
id: I-0058
title: flai test has no time limit, so a harness test that leaves a socket open holds the call until the MCP tool times out
class: efficiency
status: closed
count: 1
cost: 30m
first_reported: 2026-11-28T22:53:19Z
last_reported: 2026-11-28T22:53:19Z
updated: 2026-12-07T22:53:29Z
---

# I-0058 flai test has no time limit, so a harness test that leaves a socket open holds the call until the MCP tool times out

## Description
flai test has no time limit, so a harness test that leaves a socket open holds the call until the MCP tool times out

## Instances

### 2026-11-28T22:53:19Z
Story: S-0058.
T-0248's sub-agent ran flai test on scripts/harness-config.test.mjs while a new loopback WebSocket test left a socket open, so node --test never exited. The call hung for 30 minutes until the MCP call timed out, with no finding naming the test. A per-tier timeout in the manifest's tests, or node --test's --test-timeout in scripts/test.sh, would have stopped it in seconds with the test's name.

## Remediation

Story S-0093 remediates this issue, created from it at 2026-12-05T23:39:35Z.
Closed 2026-12-07T22:53:29Z: S-0093 bounds every test of the harness tier in time. scripts/test.sh harness runs harness-config.test.mjs, golden-path-port-forward.test.sh, and golden-path-admin-grants.test.sh under scripts/test-bounded.sh, with limits HARNESS_CONFIG_TEST_LIMIT (default 60s), PORT_FORWARD_TEST_LIMIT (default 120s), and ADMIN_GRANTS_TEST_LIMIT (default 60s). Past its limit the bound stops the command and every process it started, names the command and the limit, and exits 124; for node --test it adds --test-timeout at three quarters of the limit, so a test awaiting forever fails with its own name. scripts/test-bounded.test.sh, in the scripts tier, reproduces the hang: a node:test file that leaves a server listening and one that awaits forever each fail within the limit, named, with nothing left running. A per-tier timeout in the manifest's tests would be flai's and is not part of this fix.
