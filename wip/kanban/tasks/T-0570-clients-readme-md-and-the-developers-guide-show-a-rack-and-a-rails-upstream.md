---
id: T-0570
type: task
nature: feature
title: clients/README.md and the developers guide show a Rack and a Rails upstream verifying the token, and tech-stack.md records the gem's dependencies
status: done
parent: S-0136
owner: bytepunx
created: 2026-12-16T06:05:56Z
updated: 2026-12-22T10:32:26Z
transitions:
  - to: ready
    at: 2026-12-22T10:27:12Z
    by: agent-S-0136
  - to: in-progress
    at: 2026-12-22T10:27:12Z
    by: agent-S-0136
  - to: done
    at: 2026-12-22T10:32:26Z
    by: agent-S-0136
stream: S-0136
tags: [clients, ruby, documentation]
touches: [clients/README.md, docs/developers/index.md, design/tech/tech-stack.md, design/system/overview.md]
after: [T-0568]
usage:
  source: log
  seconds: 314
  estimated: true
  priced_by: harness
  models:
    - model: claude-haiku-5-5
      input: 2
      output: 678
      cache_read: 2126
      cache_write: 3226
      cost: 0.0008
    - model: claude-opus-5-5
      input: 48
      output: 18840
      cache_read: 5335029
      cache_write: 66542
      cost: 1.8917
---
# T-0570 clients/README.md and the developers guide show a Rack and a Rails upstream verifying the token, and tech-stack.md records the gem's dependencies

## Work

In `clients/README.md`, add `ruby/` to the layout and a Ruby section, as the Rust section is written: the key sources, the Rack middleware and the Rails integration with an example each, and how a degraded token reaches the handler. In `docs/developers/index.md`, add "Ruby upstreams": `bundle add authstar-client` and the minimum Ruby. Record the gem's dependencies in `design/tech/tech-stack.md` and name Ruby in the `clients` row of `design/system/overview.md`.

It waits for T-0568, so the examples match the code. It shares no path with the release task, so the two run together.

## Done when

- Each example matches code the tests run.
- `flai check --strict` and the markdown tier pass.

## Notes
