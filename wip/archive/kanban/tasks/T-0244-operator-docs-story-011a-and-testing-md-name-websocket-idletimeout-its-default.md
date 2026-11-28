---
id: T-0244
type: task
nature: feature
title: Operator docs, Story 011a, and TESTING.md name websocket.idleTimeout, its default, and the session-end decision
status: done
parent: S-0057
owner: bytepunx
created: 2026-11-28T04:47:28Z
updated: 2026-11-28T22:27:20Z
transitions:
  - to: ready
    at: 2026-11-28T22:08:23Z
    by: agent-S-0057
  - to: in-progress
    at: 2026-11-28T22:23:50Z
    by: agent-S-0057
  - to: done
    at: 2026-11-28T22:27:20Z
    by: agent-S-0057
stream: S-0057
tags: [portcullis, docs]
touches: [docs/operators/portcullis-configuration.md, docs/operators/index.md, design/stories/proxy/011a-websocket-upgrade-and-passthrough.md, portcullis/TESTING.md]
after: [T-0242, T-0243]
usage:
  source: log
  seconds: 210
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 21
      output: 5315
      cache_read: 1719559
      cache_write: 23742
      cost: 0.6149
---
# T-0244 Operator docs, Story 011a, and TESTING.md name websocket.idleTimeout, its default, and the session-end decision

## Work

In `docs/operators/portcullis-configuration.md`, add a section for an application's `websocket.idleTimeout`: what it bounds, the default of 300 seconds, that `0` is refused at startup, and when to raise it. List the key in the settings index of `docs/operators/index.md`. In Story 011a's design document, replace "exact key name and default value not decided" with the key and default, and point the "Session Expiry Mid-Connection" section at the ADR T-0242 wrote. In `portcullis/TESTING.md`, list the idle-timeout and session tests and bump the counts.

Waits for T-0242 (the ADR it links) and T-0243 (the tests it lists).

## Done when

- The operator guide and its index name the key, its default, and its validation
- 011a names the key and links the ADR, with `updated` bumped
- `flai check --strict` and the markdown lint pass

## Notes
