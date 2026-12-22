---
id: T-0563
type: task
nature: feature
title: clients/README.md and the developers guide show an ASP.NET Core upstream verifying the token, and tech-stack.md records the packages' dependencies
status: done
parent: S-0135
owner: bytepunx
created: 2026-12-16T06:04:47Z
updated: 2026-12-22T10:11:49Z
transitions:
  - to: ready
    at: 2026-12-22T10:08:15Z
    by: agent-S-0135
  - to: in-progress
    at: 2026-12-22T10:08:15Z
    by: agent-S-0135
  - to: done
    at: 2026-12-22T10:11:49Z
    by: agent-S-0135
stream: S-0135
tags: [clients, dotnet, documentation]
touches: [clients/README.md, docs/developers/index.md, design/tech/tech-stack.md, design/system/overview.md]
after: [T-0561]
usage:
  source: log
  seconds: 214
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 36
      output: 14401
      cache_read: 4373361
      cache_write: 49963
      cost: 1.5047
---
# T-0563 clients/README.md and the developers guide show an ASP.NET Core upstream verifying the token, and tech-stack.md records the packages' dependencies

## Work

In `clients/README.md`, add `dotnet/` to the layout and a .NET section, as the Rust section is written: the two packages, the key sources, `AddAuthstar` and the authorization helpers with an example, and how a degraded token reaches the handler. Replace the README's line that C# ships one package with extras by what this story ships and why. In `docs/developers/index.md`, add ".NET upstreams": `dotnet add package Authstar.Client.AspNetCore` and the supported .NET versions. Record the packages' dependencies in `design/tech/tech-stack.md` and name .NET in the `clients` row of `design/system/overview.md`.

It waits for T-0561, so the examples match the code. It shares no path with the release task, so the two run together.

## Done when

- The example matches code the tests compile.
- `flai check --strict` and the markdown tier pass.

## Notes
