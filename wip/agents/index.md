---
title: Active streams
updated: 2026-12-16T06:12:26Z
---

# Active streams

| Stream | Title | Status | Last agent | Updated |
|--------|-------|--------|------------|---------|
| [S-0105](S-0105.md) | Keep's Stripe key validation swallows Stripe's error and logs nothing, so a 400 at golden-path step 4c cannot say whether Stripe refused the key or the call failed | review | agent-S-0105 | 2026-12-16T06:09:34Z |
| [S-0107](S-0107.md) | kluster_teardown of a story sent back from review answers a stale checks job and never runs, so its agent cannot get a fresh namespace | in-progress | agent-S-0107 | 2026-12-16T03:44:19Z |
| [S-0115](S-0115.md) | kluster-deploy.sh checks only RabbitMQ before deploying, so a kluster missing ClickHouse fails minutes later inside the chart's db-init hook | in-progress | agent-S-0115 | 2026-12-16T06:11:06Z |

## Strategic agents

| Agent | Activities | Cost | Seconds | Last run |
|-------|------------|------|---------|----------|
| [planner](planner.md) | 108 | 281.6684 USD | 179572 | 2026-12-16T06:06:53Z |
| [orchestrator](orchestrator.md) | 1294 | 408.8271 USD | 25260 | 2026-12-16T06:10:43Z |
| [curator](curator.md) | 92 | 125.8665 USD | 15173 | 2026-12-16T06:02:45Z |
