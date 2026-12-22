---
id: T-0557
type: task
nature: feature
title: Authstar.Client verifies an internal JWT against static keys, returns typed claims, and passes every conformance vector
status: done
parent: S-0135
owner: bytepunx
created: 2026-12-16T06:04:06Z
updated: 2026-12-22T09:54:37Z
transitions:
  - to: ready
    at: 2026-12-22T09:43:53Z
    by: agent-S-0135
  - to: in-progress
    at: 2026-12-22T09:43:53Z
    by: agent-S-0135
  - to: done
    at: 2026-12-22T09:54:37Z
    by: agent-S-0135
stream: S-0135
tags: [clients, dotnet]
touches: [clients/dotnet/Authstar.Client.sln, clients/dotnet/Directory.Build.props, clients/dotnet/.gitignore, clients/dotnet/src/Authstar.Client/Authstar.Client.csproj, clients/dotnet/src/Authstar.Client/InternalClaims.cs, clients/dotnet/src/Authstar.Client/ErrorReason.cs, clients/dotnet/src/Authstar.Client/AuthstarJwtException.cs, clients/dotnet/src/Authstar.Client/InternalJwtVerifier.cs, clients/dotnet/src/Authstar.Client/IKeySource.cs, clients/dotnet/src/Authstar.Client/StaticKeySource.cs, clients/dotnet/tests/Authstar.Client.Tests/Authstar.Client.Tests.csproj, clients/dotnet/tests/Authstar.Client.Tests/InternalJwtVerifierTests.cs, clients/dotnet/tests/Authstar.Client.Tests/ConformanceTests.cs]
after: [T-0559]
usage:
  source: log
  seconds: 644
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 64
      output: 25800
      cache_read: 7835074
      cache_write: 89511
      cost: 2.6957
---
# T-0557 Authstar.Client verifies an internal JWT against static keys, returns typed claims, and passes every conformance vector

## Work

Create the solution at `clients/dotnet` with `Directory.Build.props` holding the shared settings (nullable on, warnings as errors, the .NET versions still in Microsoft's support as target frameworks, one version for every package), the `Authstar.Client` project, and its test project. Use Microsoft's `Microsoft.IdentityModel.JsonWebTokens` or another maintained JOSE library, and say why in the project's README section.

Write immutable typed claims, `ErrorReason` with the contract's codes and the HTTP status each gives (401, or 503 for `key-resolution-failed`), `AuthstarJwtException`, the `IKeySource` interface, static keys from a JWKS document, and `InternalJwtVerifier` with a `TimeProvider` for the time to verify at. Follow `clients/conformance/README.md` rule by rule. Test the cases in `InternalJwtVerifierTests`, and in `ConformanceTests` read `clients/conformance/jwks.json` and `vectors.json` and check every vector.

This task waits for none: it is the solution's first.

## Done when

- `dotnet test` passes in `clients/dotnet` (run through Docker, as the host has no SDK), every vector included.
- A degraded token returns claims and throws nothing.

## Notes
