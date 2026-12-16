---
id: T-0570
type: task
nature: feature
title: clients/README.md and the developers guide show a Rack and a Rails upstream verifying the token, and tech-stack.md records the gem's dependencies
status: backlog
parent: S-0136
owner: bytepunx
created: 2026-12-16T06:05:56Z
updated: 2026-12-16T06:05:56Z
transitions: []
stream: S-0136
tags: [clients, ruby, documentation]
touches: [clients/README.md, docs/developers/index.md, design/tech/tech-stack.md, design/system/overview.md]
after: [T-0568]
---
# T-0570 clients/README.md and the developers guide show a Rack and a Rails upstream verifying the token, and tech-stack.md records the gem's dependencies

## Work

In `clients/README.md`, add `ruby/` to the layout and a Ruby section, as the Rust section is written: the key sources, the Rack middleware and the Rails integration with an example each, and how a degraded token reaches the handler. In `docs/developers/index.md`, add "Ruby upstreams": `bundle add authstar-client` and the minimum Ruby. Record the gem's dependencies in `design/tech/tech-stack.md` and name Ruby in the `clients` row of `design/system/overview.md`.

It waits for T-0568, so the examples match the code. It shares no path with the release task, so the two run together.

## Done when

- Each example matches code the tests run.
- `flai check --strict` and the markdown tier pass.

## Notes
