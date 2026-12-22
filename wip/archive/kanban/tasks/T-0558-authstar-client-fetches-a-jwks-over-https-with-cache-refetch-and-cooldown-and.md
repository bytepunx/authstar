---
id: T-0558
type: task
nature: feature
title: Authstar.Client fetches a JWKS over HTTPS with cache, refetch, and cooldown, and resolves each tenant's JWKS from its domain
status: done
parent: S-0135
owner: bytepunx
created: 2026-12-16T06:04:13Z
updated: 2026-12-22T09:59:13Z
transitions:
  - to: ready
    at: 2026-12-22T09:55:42Z
    by: agent-S-0135
  - to: in-progress
    at: 2026-12-22T09:55:42Z
    by: agent-S-0135
  - to: done
    at: 2026-12-22T09:59:13Z
    by: agent-S-0135
stream: S-0135
tags: [clients, dotnet]
touches: [clients/dotnet/src/Authstar.Client/JwksKeySource.cs, clients/dotnet/src/Authstar.Client/PerTenantJwksKeySource.cs, clients/dotnet/tests/Authstar.Client.Tests/JwksKeySourceTests.cs, clients/dotnet/tests/Authstar.Client.Tests/PerTenantJwksKeySourceTests.cs]
after: [T-0557]
usage:
  source: log
  seconds: 211
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 25
      output: 10250
      cache_read: 3112621
      cache_write: 35560
      cost: 1.0709
---
# T-0558 Authstar.Client fetches a JWKS over HTTPS with cache, refetch, and cooldown, and resolves each tenant's JWKS from its domain

## Work

Write `JwksKeySource` and `PerTenantJwksKeySource`, each an `IKeySource`, on an `HttpClient` the caller may give (so `IHttpClientFactory` can supply it), as the contract in `clients/conformance/README.md` gives them: HTTPS only, cached up to 10 minutes, one more fetch on an unknown `kid` with a 30-second cooldown, a failed fetch as `key-resolution-failed`; the tenant value checked as a slug before it builds `https://authstar.<domain>/.well-known/jwks.json`, a resolver the caller gives, one source per tenant, and verifying with no fixed expected tenant. Both are thread-safe and asynchronous.

Test them with a fake `HttpMessageHandler`: caching, a rotation picked up on a new `kid`, the cooldown, a refused `http://` URL, two tenants, and a tenant value with a dot or slash refused before any request.

It waits for T-0557, whose `IKeySource` it implements. It adds no package, so it leaves the project files alone and runs beside the tier task.

## Done when

- `dotnet test` passes in `clients/dotnet`.

## Notes
