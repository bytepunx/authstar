---
id: T-0560
type: task
nature: feature
title: Authstar.Client.AspNetCore adds an authentication scheme that verifies the Bearer token and builds a ClaimsPrincipal from the claims
status: done
parent: S-0135
owner: bytepunx
created: 2026-12-16T06:04:27Z
updated: 2026-12-22T10:05:10Z
transitions:
  - to: ready
    at: 2026-12-22T09:59:39Z
    by: agent-S-0135
  - to: in-progress
    at: 2026-12-22T09:59:39Z
    by: agent-S-0135
  - to: done
    at: 2026-12-22T10:05:10Z
    by: agent-S-0135
stream: S-0135
tags: [clients, dotnet, aspnetcore]
touches: [clients/dotnet/Authstar.Client.sln, clients/dotnet/src/Authstar.Client.AspNetCore/Authstar.Client.AspNetCore.csproj, clients/dotnet/src/Authstar.Client.AspNetCore/AuthstarAuthenticationHandler.cs, clients/dotnet/src/Authstar.Client.AspNetCore/AuthstarAuthenticationOptions.cs, clients/dotnet/src/Authstar.Client.AspNetCore/AuthstarAuthenticationExtensions.cs, clients/dotnet/tests/Authstar.Client.AspNetCore.Tests/Authstar.Client.AspNetCore.Tests.csproj, clients/dotnet/tests/Authstar.Client.AspNetCore.Tests/AuthenticationHandlerTests.cs, clients/dotnet/src/Authstar.Client.AspNetCore/AuthstarClaimTypes.cs]
after: [T-0558]
usage:
  source: log
  seconds: 331
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 37
      output: 14916
      cache_read: 4529680
      cache_write: 51749
      cost: 1.5584
---
# T-0560 Authstar.Client.AspNetCore adds an authentication scheme that verifies the Bearer token and builds a ClaimsPrincipal from the claims

## Work

Add the `Authstar.Client.AspNetCore` project, referencing the core project and the ASP.NET Core shared framework, and its test project, to the solution. Write an `AuthenticationHandler` with its options (the JWKS URL and expected tenant, the per-tenant mode with a resolver, or any `IKeySource`) and `AddAuthstar(...)` on `AuthenticationBuilder`. The handler reads the `Authorization: Bearer` token, verifies it, and builds a `ClaimsPrincipal` with `sub` as the name, the email, the tenant, each role and each permission as claims of two distinct types, and the typed claims reachable from `HttpContext`. A missing or refused token challenges with 401 and `WWW-Authenticate: Bearer`; `key-resolution-failed` answers 503; a degraded token authenticates with no roles or permissions.

Test it with `WebApplicationFactory` or a `TestServer` on a minimal API for each case the story's third criterion lists.

It waits for T-0558, whose key sources the options build, and changes the solution file after T-0557.

## Done when

- `dotnet test` passes in `clients/dotnet` with the project.

## Notes
