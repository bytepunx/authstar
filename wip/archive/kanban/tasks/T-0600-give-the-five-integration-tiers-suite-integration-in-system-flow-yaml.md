---
id: T-0600
type: task
nature: improvement
title: "Give the five *-integration tiers suite: integration in system-flow.yaml"
status: done
parent: S-0144
owner: bytepunx
created: 2026-12-22T03:31:27Z
updated: 2026-12-22T07:05:21Z
transitions:
  - to: ready
    at: 2026-12-22T07:05:05Z
    by: agent-S-0144
  - to: in-progress
    at: 2026-12-22T07:05:05Z
    by: agent-S-0144
  - to: done
    at: 2026-12-22T07:05:21Z
    by: agent-S-0144
stream: S-0144
tags: [workflow]
touches: [system-flow.yaml]
usage:
  source: log
  seconds: 16
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 6
      output: 838
      cache_read: 360576
      cache_write: 10677
      cost: 0.1743
  strategic:
    - kind: orchestrator
      seconds: 5
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 1
          output: 13
          cache_read: 74539
          cache_write: 1344
          cost: 0.083
---
# T-0600 Give the five *-integration tiers suite: integration in system-flow.yaml

## Work

Add `suite: integration` to each of the five test tiers `chronicle-integration`, `herald-integration`, `keep-integration`, `lookout-integration`, and `tower-integration` under `tests:` in `system-flow.yaml`, as TH-0290 settled. Change nothing else in the tiers: their names, commands, paths, and formats stay. No tier gets `suite: smoke`, since the project has no smoke tier. This task waits for none: it is the first layer, and the lane's `runs` in T-0601 names this suite.

## Done when

- [ ] The five `*-integration` tiers, and no other tier, carry `suite: integration` in `system-flow.yaml`.
- [ ] `flai test --suite integration --all` runs those five tiers and no other, as the story's second criterion asks.
- [ ] `flai check --strict` reports nothing new on `system-flow.yaml`.

## Notes
