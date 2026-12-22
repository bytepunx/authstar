---
id: T-0565
type: task
nature: feature
title: The authstar-client gem fetches a JWKS over HTTPS with cache, refetch, and cooldown, and resolves each tenant's JWKS from its domain
status: done
parent: S-0136
owner: bytepunx
created: 2026-12-16T06:05:22Z
updated: 2026-12-22T10:19:07Z
transitions:
  - to: ready
    at: 2026-12-22T10:14:17Z
    by: agent-S-0136
  - to: in-progress
    at: 2026-12-22T10:14:17Z
    by: agent-S-0136
  - to: done
    at: 2026-12-22T10:19:07Z
    by: agent-S-0136
stream: S-0136
tags: [clients, ruby]
touches: [clients/ruby/lib/authstar/client/jwks_keys.rb, clients/ruby/lib/authstar/client/per_tenant_keys.rb, clients/ruby/test/jwks_keys_test.rb, clients/ruby/test/per_tenant_keys_test.rb]
after: [T-0564]
usage:
  source: log
  seconds: 290
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 22
      output: 7970
      cache_read: 2546689
      cache_write: 28508
      cost: 0.8631
---
# T-0565 The authstar-client gem fetches a JWKS over HTTPS with cache, refetch, and cooldown, and resolves each tenant's JWKS from its domain

## Work

Write `JwksKeys` and `PerTenantKeys` on the standard library's `Net::HTTP`, as the contract in `clients/conformance/README.md` gives them: HTTPS only, cached up to 10 minutes, one more fetch on an unknown `kid` with a 30-second cooldown, a failed fetch as `key-resolution-failed`; the tenant value checked as a slug before it builds `https://authstar.<domain>/.well-known/jwks.json`, a resolver the caller gives, one source per tenant, and verifying with no fixed expected tenant. Both guard their caches with a mutex, for threaded servers.

Test them against a local HTTPS server with a test certificate: caching, a rotation picked up on a new `kid`, the cooldown, a refused `http://` URL, two tenants, and a tenant value with a dot or slash refused before any fetch.

It waits for T-0564, whose key-source duck type it implements. It adds no gem, so it leaves the gemspec and lock alone and runs beside the tier and Rack tasks.

## Done when

- `bundle exec rake` passes in `clients/ruby`.

## Notes
