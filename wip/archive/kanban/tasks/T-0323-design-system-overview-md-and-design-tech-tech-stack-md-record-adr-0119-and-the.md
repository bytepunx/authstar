---
id: T-0323
type: task
nature: feature
title: design/system/overview.md and design/tech/tech-stack.md record ADR-0119 and the hook's amqplib
status: done
parent: S-0070
owner: alex
created: 2026-12-02T19:20:39Z
updated: 2026-12-02T19:21:04Z
transitions:
  - to: ready
    at: 2026-12-02T19:20:42Z
    by: agent-S-0070
  - to: in-progress
    at: 2026-12-02T19:20:42Z
    by: agent-S-0070
  - to: done
    at: 2026-12-02T19:21:04Z
    by: agent-S-0070
stream: S-0070
tags: []
touches: [design/system/overview.md, design/tech/tech-stack.md]
usage:
  source: log
  seconds: 22
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 11
      output: 2576
      cache_read: 797881
      cache_write: 13370
      cost: 0.3094
---

# T-0323 design/system/overview.md and design/tech/tech-stack.md record ADR-0119 and the hook's amqplib

## Work

Keep the living design true to ADR-0119: overview's Messaging row says the chart provisions no vhost or users and its hook checks each service's URL, and the chart row names the check, both linking ADR-0119; tech-stack's RabbitMQ line says chart/hook uses plain `amqplib`, no connection manager, for its one-shot check. It waits for nothing: T-0302 to T-0306 are done.

## Done when

- Both files link ADR-0119 and their `updated` is today's date

## Notes
