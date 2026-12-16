---
id: T-0500
type: task
nature: remediation
title: Close I-0098 naming S-0100's 90 s broker startup timeout and the runs under load that confirm it
status: backlog
parent: S-0120
owner: bytepunx
created: 2026-12-16T02:51:23Z
updated: 2026-12-16T02:51:23Z
transitions: []
stream: S-0120
tags: [chronicle, tests]
touches: [design/issues/I-0098-chronicle-s-rabbitmq-integration-spec-fails-under-host-load-the-broker.md, design/issues/summary.md]
after: [T-0499]
usage:
  source: sum
  seconds: 0
  models: []
  strategic:
    - kind: orchestrator
      seconds: 15
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 0
          output: 10
          cache_read: 31197
          cache_write: 710
          cost: 0.0342
---
# T-0500 Close I-0098 naming S-0100's 90 s broker startup timeout and the runs under load that confirm it

## Work

Close I-0098 with `flai issue close I-0098 --reason`. The reason names S-0100's commit a86523a3, which starts chronicle's broker through `chronicle/spec/lib/rabbitmq-broker.ts` with a 90 s startup timeout. It also names the runs under load from T-0499, and any timeout change T-0499 made. This task waits for T-0499, because the reason cites what T-0499's runs found.

## Done when

- I-0098 is closed, and its reason names the fix and the runs that confirm it
- `design/issues/summary.md` no longer lists I-0098 as open

## Notes
