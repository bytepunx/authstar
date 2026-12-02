---
id: T-0306
type: task
nature: feature
title: chart/README.md names the RabbitMQ prerequisite, each service's user and permissions, and the hook's check
status: done
parent: S-0070
owner: bytepunx
created: 2026-11-29T13:47:35Z
updated: 2026-12-02T19:20:26Z
transitions:
  - to: ready
    at: 2026-12-02T19:19:16Z
    by: agent-S-0070
  - to: in-progress
    at: 2026-12-02T19:19:16Z
    by: agent-S-0070
  - to: done
    at: 2026-12-02T19:20:26Z
    by: agent-S-0070
stream: S-0070
tags: [hook]
touches: [chart/README.md]
after: [T-0302, T-0304]
usage:
  source: log
  seconds: 70
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 16
      output: 3842
      cache_read: 1189844
      cache_write: 19939
      cost: 0.4614
---
# T-0306 chart/README.md names the RabbitMQ prerequisite, each service's user and permissions, and the hook's check

## Work

Add the RabbitMQ prerequisite to `chart/README.md`'s prerequisites: the vhost, each service's user and permissions as the ADR records them, where each service's `rabbitmqUrl` goes in the values, and `hook.checks.rabbitmq`. It waits for the ADR and the switch it names.

## Done when

- `chart/README.md` agrees with the ADR, and the markdown lint passes on it

## Notes
