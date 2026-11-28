---
title: Active streams
updated: 2026-11-28T21:45:26Z
---

# Active streams

| Stream | Title | Status | Last agent | Updated |
|--------|-------|--------|------------|---------|
| [S-0043](S-0043.md) | The golden path exits without a FAIL line when a curl to tower cannot connect, so its log stops mid-step | review | agent-S-0043 | 2026-11-28T06:23:09Z |
| [S-0048](S-0048.md) | integration/.sops.yaml and integration/secrets/authstar/** are committed but nothing reads them since provision.sh pushes from the checkout | review | agent-S-0048 | 2026-11-28T06:24:29Z |
| [S-0053](S-0053.md) | Tower stalls on POST /identities/resolve after its post-provisioning restart, so portcullis's callback gives up after 5s and the golden-path login gets 500 | review | agent-S-0053 | 2026-11-28T06:37:22Z |
| [S-0055](S-0055.md) | portcullis forwards a WebSocket handshake to the upstream and passes bytes both ways after its 101 | in-progress | agent-S-0055 | 2026-11-28T05:19:50Z |

## Strategic agents

| Agent | Activities | Cost | Seconds | Last run |
|-------|------------|------|---------|----------|
| [planner](planner.md) | 35 | 101.6877 USD | 18778 | 2026-11-28T05:04:34Z |
| [orchestrator](orchestrator.md) | 549 | 174.6197 USD | 10283 | 2026-11-28T06:38:37Z |
| [curator](curator.md) | 33 | 47.2186 USD | 5431 | 2026-11-28T05:52:23Z |
