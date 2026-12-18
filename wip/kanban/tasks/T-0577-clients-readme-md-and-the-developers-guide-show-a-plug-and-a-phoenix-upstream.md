---
id: T-0577
type: task
nature: feature
title: clients/README.md and the developers guide show a Plug and a Phoenix upstream verifying the token, and tech-stack.md records the library's dependencies
status: done
parent: S-0137
owner: bytepunx
created: 2026-12-16T06:07:13Z
updated: 2026-12-18T17:59:10Z
transitions:
  - to: ready
    at: 2026-12-18T17:55:30Z
    by: agent-S-0137
  - to: in-progress
    at: 2026-12-18T17:55:30Z
    by: agent-S-0137
  - to: done
    at: 2026-12-18T17:59:10Z
    by: agent-S-0137
stream: S-0137
tags: [clients, elixir, documentation]
touches: [clients/README.md, docs/developers/index.md, design/tech/tech-stack.md, design/system/overview.md]
after: [T-0575]
usage:
  source: log
  seconds: 220
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 35
      output: 13461
      cache_read: 3009398
      cache_write: 40751
      cost: 1.1305
---
# T-0577 clients/README.md and the developers guide show a Plug and a Phoenix upstream verifying the token, and tech-stack.md records the library's dependencies

## Work

In `clients/README.md`, add `elixir/` to the layout and an Elixir section, as the Rust section is written: the key sources and their supervision, the Plug and the Phoenix helpers with an example each, what the socket helper can and cannot see, and how a degraded token reaches the handler. In `docs/developers/index.md`, add "Elixir upstreams": the `mix.exs` dependency line and the minimum Elixir and OTP. Record the library's dependencies in `design/tech/tech-stack.md` and name Elixir in the `clients` row of `design/system/overview.md`.

It waits for T-0575, so the examples match the code. It shares no path with the release task, so the two run together.

## Done when

- Each example matches code the tests run, or is a doctest.
- `flai check --strict` and the markdown tier pass.

## Notes
