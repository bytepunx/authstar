---
id: T-0561
type: task
nature: feature
title: Authstar.Client.AspNetCore's authorization helpers require an authstar role or permission on an endpoint or policy
status: done
parent: S-0135
owner: bytepunx
created: 2026-12-16T06:04:38Z
updated: 2026-12-22T10:07:46Z
transitions:
  - to: ready
    at: 2026-12-22T10:05:18Z
    by: agent-S-0135
  - to: in-progress
    at: 2026-12-22T10:05:19Z
    by: agent-S-0135
  - to: done
    at: 2026-12-22T10:07:46Z
    by: agent-S-0135
stream: S-0135
tags: [clients, dotnet, aspnetcore]
touches: [clients/dotnet/src/Authstar.Client.AspNetCore/AuthstarAuthorizationExtensions.cs, clients/dotnet/tests/Authstar.Client.AspNetCore.Tests/AuthorizationTests.cs]
after: [T-0560]
usage:
  source: log
  seconds: 147
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 16
      output: 6467
      cache_read: 1963978
      cache_write: 22437
      cost: 0.6757
---
# T-0561 Authstar.Client.AspNetCore's authorization helpers require an authstar role or permission on an endpoint or policy

## Work

Write `AuthstarAuthorizationExtensions`: `RequireAuthstarRole(...)` and `RequireAuthstarPermission(...)` on `AuthorizationPolicyBuilder`, and the matching endpoint conventions for minimal APIs, each reading the claim type T-0560 gives roles or permissions, so a role never satisfies a permission check nor the reverse. A degraded token fails both, answering 403, since its roles and permissions are empty by design. Test them on a minimal API and an MVC controller: a role allowed, a permission allowed, a role refused where a permission of the same name is required, and a degraded token refused.

It waits for T-0560, whose claim types it reads.

## Done when

- `dotnet test` passes in `clients/dotnet`.

## Notes
