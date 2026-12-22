---
id: S-0135
type: story
nature: feature
title: ".NET packages verify the internal JWT, with an ASP.NET Core authentication scheme and authorization policies, and publish to NuGet"
status: done
parent: E-0008
owner: bytepunx
created: 2026-12-16T06:03:56Z
updated: 2026-12-22T11:16:09Z
transitions:
  - to: ready
    at: 2026-12-22T08:48:36Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-22T09:40:03Z
    by: agent-S-0135
  - to: review
    at: 2026-12-22T10:36:39Z
    by: agent-S-0135
  - to: validate
    at: 2026-12-22T11:10:43Z
    by: flai
  - to: done
    at: 2026-12-22T11:16:09Z
    by: bytepunx
tags: [clients, dotnet]
topics: [jwt, documentation, release, dotnet]
touches: [clients/dotnet, clients/dotnet/Authstar.Client.sln, clients/dotnet/Directory.Build.props, clients/dotnet/.gitignore, clients/dotnet/src/Authstar.Client/Authstar.Client.csproj, clients/dotnet/src/Authstar.Client/InternalClaims.cs, clients/dotnet/src/Authstar.Client/ErrorReason.cs, clients/dotnet/src/Authstar.Client/AuthstarJwtException.cs, clients/dotnet/src/Authstar.Client/InternalJwtVerifier.cs, clients/dotnet/src/Authstar.Client/IKeySource.cs, clients/dotnet/src/Authstar.Client/StaticKeySource.cs, clients/dotnet/src/Authstar.Client/JwksKeySource.cs, clients/dotnet/src/Authstar.Client/PerTenantJwksKeySource.cs, clients/dotnet/tests/Authstar.Client.Tests/Authstar.Client.Tests.csproj, clients/dotnet/tests/Authstar.Client.Tests/InternalJwtVerifierTests.cs, clients/dotnet/tests/Authstar.Client.Tests/ConformanceTests.cs, clients/dotnet/tests/Authstar.Client.Tests/JwksKeySourceTests.cs, clients/dotnet/tests/Authstar.Client.Tests/PerTenantJwksKeySourceTests.cs, clients/dotnet/src/Authstar.Client.AspNetCore/Authstar.Client.AspNetCore.csproj, clients/dotnet/src/Authstar.Client.AspNetCore/AuthstarAuthenticationHandler.cs, clients/dotnet/src/Authstar.Client.AspNetCore/AuthstarAuthenticationOptions.cs, clients/dotnet/src/Authstar.Client.AspNetCore/AuthstarAuthenticationExtensions.cs, clients/dotnet/src/Authstar.Client.AspNetCore/AuthstarAuthorizationExtensions.cs, clients/dotnet/tests/Authstar.Client.AspNetCore.Tests/Authstar.Client.AspNetCore.Tests.csproj, clients/dotnet/tests/Authstar.Client.AspNetCore.Tests/AuthenticationHandlerTests.cs, clients/dotnet/tests/Authstar.Client.AspNetCore.Tests/AuthorizationTests.cs, system-flow.yaml, scripts/test.sh, scripts/README.md, ".github/workflows/ci.yml", docs/contributors/index.md, clients/release-please-config.json, clients/.release-please-manifest.json, ".github/workflows/publish-dotnet.yml", docs/operators/index.md, clients/README.md, docs/developers/index.md, design/tech/tech-stack.md, design/system/overview.md, design/issues/I-0099-a-story-s-worktree-starts-with-no-node-modules-so-its-close-out-stops-at-the.md, design/issues/summary.md, clients/dotnet/.editorconfig, clients/dotnet/global.json, clients/dotnet/src/Authstar.Client/JwksDocument.cs]
after: [S-0127]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 3412
  priced_by: harness
  turns:
    - day: 2026-12-22
      ceremony: 3
      work: 103
  subagents:
    - type: fork
      runs: 6
      calls: 79
      cost: 7.2473
      last: 2026-12-22T10:09:02Z
  models:
    - model: claude-opus-5-5
      input: 404
      output: 162435
      cache_read: 49328352
      cache_write: 563546
      cost: 16.9715
  strategic:
    - kind: planner
      seconds: 215
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 46
          output: 19860
          cache_read: 2206346
          cache_write: 130344
          cost: 1.8814
    - kind: orchestrator
      seconds: 90
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 38
          output: 269
          cache_read: 1322623
          cache_write: 280656
          cost: 1.7516
cost_of_delay:
  value: 90.91
  by: planner-S-0135
  at: 2026-12-22T08:50:46Z
forecast:
  duration: 1h50m
  delivery: 2026-12-22T17:57:00Z
  basis: "Its own forecast of 1h50m; 3rd in the pull order with an in-progress limit of 2, behind S-0133, S-0134, S-0110 and S-0114."
  by: flai
  at: 2026-12-22T08:52:41Z
finalized:
  by: bytepunx
  at: 2026-12-22T08:47:25Z
---
# S-0135 .NET packages verify the internal JWT, with an ASP.NET Core authentication scheme and authorization policies, and publish to NuGet

## Goal

A .NET application behind portcullis verifies the internal JWT with a package from this repository instead of hand-rolling it. `clients/` has no .NET directory yet. The packages live at `clients/dotnet` as one solution: `Authstar.Client`, the framework-free core, and `Authstar.Client.AspNetCore`, an authentication scheme and authorization policies for ASP.NET Core, which serves MVC, minimal APIs, SignalR, and gRPC alike and is the framework nearly every .NET web application runs on. The two are built from one source tree and released together at one version, so the integration always matches its core.

It keeps the contract in `clients/conformance/README.md` and passes every vector there.

## Acceptance criteria

- [x] `Authstar.Client` verifies an internal JWT as the contract says, returns typed, immutable claims with `EnrichmentStatus` as a value, `Roles` and `Permissions` apart, and an `Email` helper, refuses with an exception carrying the contract's reason code, and passes every vector in `clients/conformance` at the vector's time
- [x] It offers the contract's three key sources, a fixed JWKS URL, the per-tenant source with a resolver the caller gives, and static keys, each thread-safe and asynchronous
- [x] `Authstar.Client.AspNetCore` gives an authentication scheme, added with one call, that verifies the Bearer token and builds a `ClaimsPrincipal` holding the claims, roles and permissions as distinct claim types, and answers as the contract says; and authorization policy helpers that require a role or a permission. Each is tested for a valid, a degraded, an expired, a wrong-tenant, and a missing token, and a WebSocket upgrade request
- [x] `clients/dotnet` is a sub-project in `system-flow.yaml` with a test tier that runs `dotnet test` through `scripts/run-in-image.sh` in a pinned .NET SDK image, and CI builds it on each .NET version it targets
- [x] It is a release-please component with a publish workflow that packs and pushes both packages to NuGet on its tag; the NuGet account, the package ID prefix, and the push credential are listed in `docs/operators/index.md` as the operator's steps
- [x] `clients/README.md` and `docs/developers/index.md` show an ASP.NET Core upstream verifying the token, `design/tech/tech-stack.md` records each dependency, and `design/system/overview.md`'s `clients` row names .NET

## Tasks
- T-0557 Authstar.Client verifies an internal JWT against static keys, returns typed claims, and passes every conformance vector
- T-0558 Authstar.Client fetches a JWKS over HTTPS with cache, refetch, and cooldown, and resolves each tenant's JWKS from its domain
- T-0559 clients/dotnet is a sub-project with a test tier in a pinned .NET SDK image, and CI builds it on each target framework
- T-0560 Authstar.Client.AspNetCore adds an authentication scheme that verifies the Bearer token and builds a ClaimsPrincipal from the claims
- T-0561 Authstar.Client.AspNetCore's authorization helpers require an authstar role or permission on an endpoint or policy
- T-0562 The .NET packages are a release-please component that a workflow packs and pushes to NuGet on its tag
- T-0563 clients/README.md and the developers guide show an ASP.NET Core upstream verifying the token, and tech-stack.md records the packages' dependencies

## Notes

Drafted by the planner for E-0008. The package IDs are the planner's recommendation on the plan's thread. `clients/README.md` says C# should ship one package with integrations as extras; NuGet has no extras, and one package referencing ASP.NET Core would force it on every non-web consumer, so this story ships two packages from one solution at one version and updates that README line. The host has no .NET SDK: the tier runs it in Docker, as S-0127's `scripts/run-in-image.sh` allows.

### Planning

Revisited by planner-S-0135 on 2026-12-22, after the operator finalized the story. The seven tasks E-0008's planner drafted stand. Two touches were added, and the forecast and cost of delay were redone.

Tasks and layers:

| Layer | Tasks | Why |
|-------|-------|-----|
| 1 | T-0557 | The solution, the core, and verification against static keys |
| 2 | T-0558, T-0559 | Key sources and the tier build on T-0557; no path in common |
| 3 | T-0560 | The authentication scheme; after T-0558, whose key sources its options build |
| 4 | T-0561 | Authorization helpers; after T-0560, whose claim types they read |
| 5 | T-0562, T-0563 | Release and docs, once both packages are whole; no path in common |

Touches, and where each came from (none was declared before E-0008's plan):

| Touch | Source |
|-------|--------|
| `clients/dotnet` (folder) | layout: a new directory. Kept as a folder touch because the agent may add files there, such as a `global.json`, a package icon, a `version.txt` for release-please, or fixtures, that no task can name yet; no other open story touches below it |
| `clients/dotnet/*.sln`, `Directory.Build.props`, each project's `.csproj` and `.cs` files | design: `clients/README.md` § Core; criteria 1 to 3 |
| `clients/dotnet/.gitignore` | layout, added in this revisit to T-0557: `dotnet build` writes `bin/` and `obj/`, which `clients/.gitignore` does not leave out |
| `system-flow.yaml`, `scripts/test.sh`, `.github/workflows/ci.yml`, `docs/contributors/index.md` | layout: how S-0132 added the Go tier and S-0137 the Elixir one; criterion 4 |
| `scripts/README.md` | co-change: it describes what `scripts/test.sh` runs. The Elixir sibling S-0137 changed it with `scripts/test.sh`. Added in this revisit to T-0559, since no task carried it before |
| `clients/release-please-config.json`, `clients/.release-please-manifest.json`, `.github/workflows/publish-dotnet.yml`, `docs/operators/index.md` | criterion 5 |
| `clients/README.md`, `docs/developers/index.md`, `design/tech/tech-stack.md`, `design/system/overview.md` | criterion 6 |

Outside its package folder, S-0137's branch, the nearest sibling, changed these same files and no others but its issues. `flai touches suggest` also listed `integration/README.md`, `chart/README.md`, `portcullis/TESTING.md`, `scripts/install.sh`, `Makefile`, and the TypeScript packages' files. This story changes none of them: the tier runs in Docker, so nothing is installed on the host.

`after`: S-0127, done. This story reads S-0127's contract (`clients/conformance/README.md`), its vectors (`clients/conformance/vectors.json` and `jwks.json`), and `scripts/run-in-image.sh`, which its tier runs. S-0133, S-0134, S-0136, and S-0137 change the same shared files, such as `scripts/test.sh` and `.github/workflows/ci.yml`. This story reads nothing they write, so none is in `after`, and a trial merge judges the overlap.

Figures:

- Forecast: `flai forecast` gave 1h24m, the median 111 s per unit of size over 16 done large feature stories, times size 45. Raised to 1h50m, down from E-0008's 2h15m. The Elixir sibling S-0137, also Docker-only with a framework integration, took 1h25m of agent time, and the Go sibling S-0132 took 50m. .NET adds a second package, two target frameworks, and a NuGet restore in Docker, so it should take longer than S-0137. It should not take the 2h15m guessed before either sibling was done. The delivery is flai's play-out with the 26 minutes added.
- Cost of delay: 90.91 USD a week, `flai cod`'s share of E-0008's 500 USD a week penalty by this story's 1h50m of the 10h05m forecast over the epic's five open stories without inputs. Kept as flai gives it: the story has no inputs of its own, and the epic's penalty is the operator's.
- 2026-12-22T11:10:43Z: moved to validate: approved by bytepunx at 2026-12-22T11:10:42Z; flai serve pulled it into the validating lane validate, first in approval order among the eligible, the lane then holding 1 of its limit of 1 (ADR-0394)
