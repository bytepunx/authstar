---
id: S-0135
type: story
nature: feature
title: ".NET packages verify the internal JWT, with an ASP.NET Core authentication scheme and authorization policies, and publish to NuGet"
status: backlog
parent: E-0008
owner: bytepunx
created: 2026-12-16T06:03:56Z
updated: 2026-12-16T06:13:20Z
transitions: []
tags: [clients, dotnet]
topics: [jwt, documentation, release, dotnet]
touches: [clients/dotnet, clients/dotnet/Authstar.Client.sln, clients/dotnet/Directory.Build.props, clients/dotnet/src/Authstar.Client/Authstar.Client.csproj, clients/dotnet/src/Authstar.Client/InternalClaims.cs, clients/dotnet/src/Authstar.Client/ErrorReason.cs, clients/dotnet/src/Authstar.Client/AuthstarJwtException.cs, clients/dotnet/src/Authstar.Client/InternalJwtVerifier.cs, clients/dotnet/src/Authstar.Client/IKeySource.cs, clients/dotnet/src/Authstar.Client/StaticKeySource.cs, clients/dotnet/src/Authstar.Client/JwksKeySource.cs, clients/dotnet/src/Authstar.Client/PerTenantJwksKeySource.cs, clients/dotnet/tests/Authstar.Client.Tests/Authstar.Client.Tests.csproj, clients/dotnet/tests/Authstar.Client.Tests/InternalJwtVerifierTests.cs, clients/dotnet/tests/Authstar.Client.Tests/ConformanceTests.cs, clients/dotnet/tests/Authstar.Client.Tests/JwksKeySourceTests.cs, clients/dotnet/tests/Authstar.Client.Tests/PerTenantJwksKeySourceTests.cs, clients/dotnet/src/Authstar.Client.AspNetCore/Authstar.Client.AspNetCore.csproj, clients/dotnet/src/Authstar.Client.AspNetCore/AuthstarAuthenticationHandler.cs, clients/dotnet/src/Authstar.Client.AspNetCore/AuthstarAuthenticationOptions.cs, clients/dotnet/src/Authstar.Client.AspNetCore/AuthstarAuthenticationExtensions.cs, clients/dotnet/src/Authstar.Client.AspNetCore/AuthstarAuthorizationExtensions.cs, clients/dotnet/tests/Authstar.Client.AspNetCore.Tests/Authstar.Client.AspNetCore.Tests.csproj, clients/dotnet/tests/Authstar.Client.AspNetCore.Tests/AuthenticationHandlerTests.cs, clients/dotnet/tests/Authstar.Client.AspNetCore.Tests/AuthorizationTests.cs, system-flow.yaml, scripts/test.sh, scripts/README.md, ".github/workflows/ci.yml", docs/contributors/index.md, clients/release-please-config.json, clients/.release-please-manifest.json, ".github/workflows/publish-dotnet.yml", docs/operators/index.md, clients/README.md, docs/developers/index.md, design/tech/tech-stack.md, design/system/overview.md]
after: [S-0127]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: sum
  seconds: 0
  models: []
  strategic:
    - kind: orchestrator
      seconds: 20
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 6
          output: 36
          cache_read: 257433
          cache_write: 31628
          cost: 0.3101
draft: true
cost_of_delay:
  value: 67.23
  by: planner-E-0008
  at: 2026-12-16T06:11:26Z
forecast:
  duration: 2h15m
  delivery: 2026-12-17T00:39:00Z
  basis: "Its own forecast of 2h15m; 23rd in the pull order with an in-progress limit of 2, behind S-0107, S-0115, S-0127, S-0109, S-0111, S-0112, S-0118, S-0119, S-0121, S-0122, S-0124, S-0125, S-0110, S-0114, S-0120, S-0123, S-0126, S-0128, S-0129, S-0130, S-0131, S-0132, S-0133 and S-0134."
  by: flai
  at: 2026-12-16T06:13:20Z
---
# S-0135 .NET packages verify the internal JWT, with an ASP.NET Core authentication scheme and authorization policies, and publish to NuGet

## Goal

A .NET application behind portcullis verifies the internal JWT with a package from this repository instead of hand-rolling it. `clients/` has no .NET directory yet. The packages live at `clients/dotnet` as one solution: `Authstar.Client`, the framework-free core, and `Authstar.Client.AspNetCore`, an authentication scheme and authorization policies for ASP.NET Core, which serves MVC, minimal APIs, SignalR, and gRPC alike and is the framework nearly every .NET web application runs on. The two are built from one source tree and released together at one version, so the integration always matches its core.

It keeps the contract in `clients/conformance/README.md` and passes every vector there.

## Acceptance criteria

- [ ] `Authstar.Client` verifies an internal JWT as the contract says, returns typed, immutable claims with `EnrichmentStatus` as a value, `Roles` and `Permissions` apart, and an `Email` helper, refuses with an exception carrying the contract's reason code, and passes every vector in `clients/conformance` at the vector's time
- [ ] It offers the contract's three key sources, a fixed JWKS URL, the per-tenant source with a resolver the caller gives, and static keys, each thread-safe and asynchronous
- [ ] `Authstar.Client.AspNetCore` gives an authentication scheme, added with one call, that verifies the Bearer token and builds a `ClaimsPrincipal` holding the claims, roles and permissions as distinct claim types, and answers as the contract says; and authorization policy helpers that require a role or a permission. Each is tested for a valid, a degraded, an expired, a wrong-tenant, and a missing token, and a WebSocket upgrade request
- [ ] `clients/dotnet` is a sub-project in `system-flow.yaml` with a test tier that runs `dotnet test` through `scripts/run-in-image.sh` in a pinned .NET SDK image, and CI builds it on each .NET version it targets
- [ ] It is a release-please component with a publish workflow that packs and pushes both packages to NuGet on its tag; the NuGet account, the package ID prefix, and the push credential are listed in `docs/operators/index.md` as the operator's steps
- [ ] `clients/README.md` and `docs/developers/index.md` show an ASP.NET Core upstream verifying the token, `design/tech/tech-stack.md` records each dependency, and `design/system/overview.md`'s `clients` row names .NET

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

Tasks and layers:

| Layer | Tasks | Why |
|-------|-------|-----|
| 1 | T-0557 | The solution, the core, and verification against static keys |
| 2 | T-0558, T-0559 | Key sources and the tier build on T-0557; no path in common |
| 3 | T-0560 | The authentication scheme; after T-0558, whose key sources its options build |
| 4 | T-0561 | Authorization helpers; after T-0560, whose claim types they read |
| 5 | T-0562, T-0563 | Release and docs, once both packages are whole; no path in common |

Touches, and where each came from (none was declared before this plan):

| Touch | Source |
|-------|--------|
| `clients/dotnet` (folder) | layout: a new directory. Kept as a folder touch because the agent may add files there, such as a `global.json`, a package icon, or fixtures, that no task can name yet; no other open story touches below it |
| `clients/dotnet/*.sln`, `Directory.Build.props`, each project's `.csproj` and `.cs` files | design: `clients/README.md` § Core; criteria 1 to 3 |
| `system-flow.yaml`, `scripts/test.sh`, `.github/workflows/ci.yml`, `docs/contributors/index.md` | layout: how S-0054 added the Rust crate's tier; criterion 4 |
| `scripts/README.md` | co-change (20%): it describes what `scripts/test.sh` runs |
| `clients/release-please-config.json`, `clients/.release-please-manifest.json`, `.github/workflows/publish-dotnet.yml`, `docs/operators/index.md` | criterion 5 |
| `clients/README.md`, `docs/developers/index.md`, `design/tech/tech-stack.md`, `design/system/overview.md` | criterion 6 |

`flai touches suggest` also listed `integration/README.md`, `chart/README.md`, `portcullis/TESTING.md`, and the TypeScript packages' files. This story changes none of them.

`after`: S-0127. This story reads S-0127's contract (`clients/conformance/README.md`), its vectors (`clients/conformance/vectors.json` and `jwks.json`), and `scripts/run-in-image.sh`, which its tier runs.

Figures:

- Forecast: `flai forecast` gave 1h23m, the median 114 s per unit of size over 12 done large feature stories, times size 43. Raised to 2h15m. The .NET SDK exists only in Docker here, every supported target framework builds and tests, and two packages ship from one solution. The delivery is flai's play-out with the 52 minutes added.
- Cost of delay: 67.23 USD a week, `flai cod`'s share of E-0008's 500 USD a week penalty by this story's forecast. Kept, for the reason S-0127 gives.
