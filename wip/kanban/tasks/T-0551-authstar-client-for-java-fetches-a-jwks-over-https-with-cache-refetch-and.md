---
id: T-0551
type: task
nature: feature
title: authstar-client for Java fetches a JWKS over HTTPS with cache, refetch, and cooldown, and resolves each tenant's JWKS from its domain
status: done
parent: S-0134
owner: bytepunx
created: 2026-12-16T06:02:57Z
updated: 2026-12-22T09:06:33Z
transitions:
  - to: ready
    at: 2026-12-22T09:02:15Z
    by: agent-S-0134
  - to: in-progress
    at: 2026-12-22T09:02:15Z
    by: agent-S-0134
  - to: done
    at: 2026-12-22T09:06:33Z
    by: agent-S-0134
stream: S-0134
tags: [clients, java]
touches: [clients/java/core/src/main/java/io/github/bytepunx/authstar/client/JwksKeySource.java, clients/java/core/src/main/java/io/github/bytepunx/authstar/client/PerTenantJwksKeySource.java, clients/java/core/src/test/java/io/github/bytepunx/authstar/client/JwksKeySourceTest.java, clients/java/core/src/test/java/io/github/bytepunx/authstar/client/PerTenantJwksKeySourceTest.java]
after: [T-0550]
usage:
  source: log
  seconds: 258
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 30
      output: 15040
      cache_read: 3085672
      cache_write: 44312
      cost: 1.2102
---
# T-0551 authstar-client for Java fetches a JWKS over HTTPS with cache, refetch, and cooldown, and resolves each tenant's JWKS from its domain

## Work

Write `JwksKeySource` and `PerTenantJwksKeySource`, each a `KeySource`, with the JDK's `java.net.http.HttpClient`, as the contract in `clients/conformance/README.md` gives them: HTTPS only, cached up to 10 minutes, one more fetch on an unknown `kid` with a 30-second cooldown, a failed fetch as `key-resolution-failed`; the tenant value checked as a slug before it builds `https://authstar.<domain>/.well-known/jwks.json`, a resolver the caller gives, one source per tenant, and verifying with no fixed expected tenant. Both are thread-safe.

Test them against a local HTTPS server with a test certificate: caching, a rotation picked up on a new `kid`, the cooldown, a refused `http://` URL, two tenants, and a tenant value with a dot or slash refused before any fetch.

It waits for T-0550, whose `KeySource` it implements. It adds no dependency, so it leaves the POMs alone and runs beside the tier and filter tasks.

## Done when

- `mvn verify` passes in `clients/java`.

## Notes
