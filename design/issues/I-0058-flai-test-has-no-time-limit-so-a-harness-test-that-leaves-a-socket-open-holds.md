---
id: I-0058
title: flai test has no time limit, so a harness test that leaves a socket open holds the call until the MCP tool times out
class: efficiency
status: open
count: 1
cost: 30m
first_reported: 2026-11-28T22:53:19Z
last_reported: 2026-11-28T22:53:19Z
updated: 2026-12-05T23:39:35Z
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
