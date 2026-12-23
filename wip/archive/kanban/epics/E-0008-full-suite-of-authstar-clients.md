---
id: E-0008
type: epic
nature: feature
title: Full suite of authstar clients
status: done
owner: bytepunx
created: 2026-12-16T05:51:58Z
updated: 2026-12-23T04:05:50Z
transitions:
  - to: ready
    at: 2026-12-16T06:12:22Z
    by: orchestrator
  - to: in-progress
    at: 2026-12-16T06:52:24Z
    by: agent-S-0127
  - to: review
    at: 2026-12-22T11:16:16Z
    by: flai
  - to: validate
    at: 2026-12-22T11:16:16Z
    by: flai
  - to: review
    at: 2026-12-22T11:16:26Z
    by: flai
  - to: in-progress
    at: 2026-12-22T11:16:26Z
    by: flai
  - to: review
    at: 2026-12-23T04:00:34Z
    by: flai
  - to: validate
    at: 2026-12-23T04:00:34Z
    by: flai
  - to: done
    at: 2026-12-23T04:05:50Z
    by: bytepunx
tags: []
touches: [clients]
usage:
  source: sum
  seconds: 32485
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
      ceremony: 26
      work: 492
    - day: 2026-12-23
      work: 61
  subagents:
    - type: fork
      runs: 57
      calls: 752
      cost: 61.7597
      last: 2026-12-22T10:27:55Z
    - type: verifier
      runs: 3
      calls: 23
      cost: 0.8299
      last: 2026-12-22T10:46:27Z
    - type: web-fetch
      runs: 1
      calls: 1
      cost: 0.0015
      last: 2026-12-22T10:31:44Z
  models:
    - model: claude-haiku-5-5
      input: 4
      output: 1356
      cache_read: 4251
      cache_write: 6451
      cost: 0.0015
    - model: claude-opus-5-5
      input: 3794
      output: 1309464
      cache_read: 390404809
      cache_write: 5861846
      cost: 145.7294
    - model: claude-sonnet-5-5
      input: 54
      output: 19636
      cache_read: 1083099
      cache_write: 210036
      cost: 0.8299
  strategic:
    - kind: planner
      seconds: 801
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 249
          output: 80620
          cache_read: 16025789
          cache_write: 487231
          cost: 9.2012
    - kind: orchestrator
      seconds: 740
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 307
          output: 2336
          cache_read: 9579775
          cache_write: 2538181
          cost: 13.1658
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
- S-0145 The rust client fails the CI build

## Notes
- 2026-12-16T06:12:22Z: moved to ready: follows S-0127, which moved to ready
- 2026-12-16T06:52:24Z: moved to in-progress: follows S-0127, which moved to in-progress
- 2026-12-22T11:16:16Z: moved to review: follows S-0136, which moved to validate
- 2026-12-22T11:16:16Z: moved to validate: follows S-0136, which moved to validate
- 2026-12-22T11:16:26Z: moved to review: follows S-0136, which moved to in-progress
- 2026-12-22T11:16:26Z: moved to in-progress: follows S-0136, which moved to in-progress
- 2026-12-23T04:00:34Z: moved to review: follows S-0136, which moved to validate
- 2026-12-23T04:00:34Z: moved to validate: follows S-0136, which moved to validate
- 2026-12-23T04:05:50Z: moved to done: follows S-0136, which moved to done
