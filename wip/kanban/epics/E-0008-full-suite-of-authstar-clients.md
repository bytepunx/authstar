---
id: E-0008
type: epic
nature: feature
title: Full suite of authstar clients
status: in-progress
owner: bytepunx
created: 2026-12-16T05:51:58Z
updated: 2026-12-16T06:52:24Z
transitions:
  - to: ready
    at: 2026-12-16T06:12:22Z
    by: orchestrator
  - to: in-progress
    at: 2026-12-16T06:52:24Z
    by: agent-S-0127
tags: []
touches: [clients]
usage:
  source: sum
  seconds: 14934
  priced_by: harness
  turns:
    - day: 2026-12-16
      ceremony: 8
      work: 114
    - day: 2026-12-17
      ceremony: 4
      work: 82
    - day: 2026-12-18
      ceremony: 5
      hand_edits: 1
      work: 143
    - day: 2026-12-19
      ceremony: 1
      work: 11
    - day: 2026-12-22
      ceremony: 1
      work: 23
  subagents:
    - type: fork
      runs: 30
      calls: 391
      cost: 30.1281
      last: 2026-12-18T17:55:56Z
    - type: verifier
      runs: 1
      calls: 8
      cost: 0.3099
      last: 2026-12-18T18:12:25Z
  models:
    - model: claude-opus-5-5
      input: 1792
      output: 591047
      cache_read: 154184940
      cache_write: 3023387
      cost: 64.0972
    - model: claude-sonnet-5-5
      input: 20
      output: 7587
      cache_read: 389766
      cache_write: 78000
      cost: 0.3099
  strategic:
    - kind: planner
      seconds: 587
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 211
          output: 69823
          cache_read: 14342272
          cache_write: 374131
          cost: 7.7436
    - kind: orchestrator
      seconds: 455
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 190
          output: 1410
          cache_read: 6047889
          cache_write: 1456147
          cost: 8.0975
cost_of_delay:
  inputs:
    penalty_per_week: 500
    by: bytepunx
    at: 2026-12-16T05:51:58Z
---
# E-0008 Full suite of authstar clients

## Outcome

Authstar needs to create and publish clients for the following languages/runtimes:

- Elixir
- Golang
- C# .Net
- Ruby
- Python
- Java
- Typescript
- Rust

For each, attempt to create a client that will plug in to middleware that is most commonly used or within the same module/library, offer adapters for the most popular/common web frameworks to maximize availability of authstar compatibility.

## Stories
- S-0127 Every authstar client passes one conformance suite, minted by portcullis's own signing code, and a new language's tier runs in a pinned Docker image
- S-0130 Express, Hono, Koa, and NestJS packages verify the internal JWT as the Fastify plugin does, and publish to npm
- S-0131 authstar-client gains a per-tenant key source and an actix-web feature, and publishes to crates.io
- S-0132 A Go module verifies the internal JWT, with net/http, Gin, and Echo middleware, and is released as a Go module tag
- S-0133 A Python package verifies the internal JWT, with Starlette and FastAPI, Django, and Flask integrations as extras, and publishes to PyPI
- S-0134 Java libraries verify the internal JWT, with a Jakarta Servlet filter and a Spring Boot starter, and publish to Maven Central
- S-0135 .NET packages verify the internal JWT, with an ASP.NET Core authentication scheme and authorization policies, and publish to NuGet
- S-0136 A Ruby gem verifies the internal JWT, with Rack middleware and a Rails integration, and publishes to RubyGems
- S-0137 An Elixir library verifies the internal JWT, with a Plug and a Phoenix integration, and publishes to Hex

## Notes
- 2026-12-16T06:12:22Z: moved to ready: follows S-0127, which moved to ready
- 2026-12-16T06:52:24Z: moved to in-progress: follows S-0127, which moved to in-progress
