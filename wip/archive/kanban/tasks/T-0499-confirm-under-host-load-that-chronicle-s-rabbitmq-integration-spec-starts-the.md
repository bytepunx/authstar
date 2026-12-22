---
id: T-0499
type: task
nature: remediation
title: Confirm under host load that chronicle's RabbitMQ integration spec starts the broker within S-0100's 90 s timeout
status: done
parent: S-0120
owner: bytepunx
created: 2026-12-16T02:51:15Z
updated: 2026-12-18T21:50:09Z
transitions:
  - to: ready
    at: 2026-12-18T21:42:28Z
    by: agent-S-0120
  - to: in-progress
    at: 2026-12-18T21:42:28Z
    by: agent-S-0120
  - to: done
    at: 2026-12-18T21:50:09Z
    by: agent-S-0120
stream: S-0120
tags: [chronicle, tests]
usage:
  source: log
  seconds: 461
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 47
      output: 6996
      cache_read: 2463081
      cache_write: 71723
      cost: 1.2065
  strategic:
    - kind: orchestrator
      seconds: 15
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 1
          output: 11
          cache_read: 31197
          cache_write: 711
          cost: 0.0342
---
# T-0499 Confirm under host load that chronicle's RabbitMQ integration spec starts the broker within S-0100's 90 s timeout

## Work

Run chronicle's integration tier, `flai test chronicle/spec/integration/rabbitmq.integration.spec.ts`, at least five times. Run at least two of them while the host is loaded, such as alongside another service's integration tier or a kluster deploy. Record each run's outcome and how long the broker took to start in the story's narrative. Also confirm that `chronicle/spec/behavior/rabbitmq-broker.spec.ts`, S-0100's reproduction of the 30 s default, passes. Change `chronicle/spec/lib/rabbitmq-broker.ts` only if a run fails because the broker took longer than its timeout. In that case, record an I-0098 instance and raise the timeout from the startup times you measured. This task waits for no other: S-0100's fix is on main.

## Done when

- At least five runs of chronicle's RabbitMQ integration spec pass, two of them under host load, and the narrative records them
- `chronicle/spec/behavior/rabbitmq-broker.spec.ts` passes

## Notes
