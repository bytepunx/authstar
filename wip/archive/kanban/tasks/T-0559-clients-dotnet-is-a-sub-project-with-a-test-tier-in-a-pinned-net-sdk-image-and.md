---
id: T-0559
type: task
nature: feature
title: clients/dotnet is a sub-project with a test tier in a pinned .NET SDK image, and CI builds it on each target framework
status: done
parent: S-0135
owner: bytepunx
created: 2026-12-16T06:04:18Z
updated: 2026-12-22T09:43:15Z
transitions:
  - to: ready
    at: 2026-12-22T09:42:19Z
    by: agent-S-0135
  - to: in-progress
    at: 2026-12-22T09:42:20Z
    by: agent-S-0135
  - to: done
    at: 2026-12-22T09:43:15Z
    by: agent-S-0135
stream: S-0135
tags: [clients, dotnet, ci, testing]
touches: [system-flow.yaml, scripts/test.sh, scripts/README.md, ".github/workflows/ci.yml", docs/contributors/index.md, clients/dotnet/README.md]
usage:
  source: log
  seconds: 55
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 7
      output: 2701
      cache_read: 820315
      cache_write: 9372
      cost: 0.2822
---
# T-0559 clients/dotnet is a sub-project with a test tier in a pinned .NET SDK image, and CI builds it on each target framework

## Work

Add `clients/dotnet` as a sub-project of kind `dotnet` with `flai subproject add`, and a test tier in `system-flow.yaml` that runs `scripts/test.sh clients/dotnet` on `clients/dotnet/**` and `clients/conformance/**`. In `scripts/test.sh`, add `clients/dotnet` to the known projects and a branch that runs `dotnet test` through `scripts/run-in-image.sh` in a .NET SDK image pinned by tag, which builds every target framework, so the host needs no SDK. Add a CI job to `.github/workflows/ci.yml`, started by changes under `clients/dotnet` or `clients/conformance`, that runs the same. Say in `docs/contributors/index.md` that `make test` covers it and needs Docker.

It waits for T-0557, so the tier has a solution to run. It shares no path with T-0558, so the two run together.

## Done when

- `flai test clients/dotnet/src/Authstar.Client/InternalJwtVerifier.cs` runs the tier and passes.
- `flai check --strict` passes.

## Notes
