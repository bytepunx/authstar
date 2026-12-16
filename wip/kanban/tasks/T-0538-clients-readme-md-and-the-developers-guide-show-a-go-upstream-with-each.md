---
id: T-0538
type: task
nature: feature
title: clients/README.md and the developers guide show a Go upstream with each middleware, and tech-stack.md records the module's dependencies
status: backlog
parent: S-0132
owner: bytepunx
created: 2026-12-16T06:00:38Z
updated: 2026-12-16T06:00:38Z
transitions: []
stream: S-0132
tags: [clients, go, documentation]
touches: [clients/README.md, docs/developers/index.md, design/tech/tech-stack.md, design/system/overview.md]
after: [T-0536]
---
# T-0538 clients/README.md and the developers guide show a Go upstream with each middleware, and tech-stack.md records the module's dependencies

## Work

In `clients/README.md`, add `go/` to the layout and a Go section, as the Rust section is written: the key sources, the three middleware with an example each, and how a degraded token reaches the handler. In `docs/developers/index.md`, add "Go upstreams": `go get github.com/bytepunx/authstar/clients/go@latest` and the minimum Go. Record the module's dependencies in `design/tech/tech-stack.md` and name Go in the `clients` row of `design/system/overview.md`.

It waits for T-0536, so the examples match the code. It shares no path with T-0537, so the two run together.

## Done when

- Each example compiles, as a Go `Example` test or by matching one.
- `flai check --strict` and the markdown tier pass.

## Notes
