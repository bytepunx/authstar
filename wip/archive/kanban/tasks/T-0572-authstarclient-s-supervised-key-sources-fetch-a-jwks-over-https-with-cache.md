---
id: T-0572
type: task
nature: feature
title: AuthstarClient's supervised key sources fetch a JWKS over HTTPS with cache, refetch, and cooldown, and resolve each tenant's JWKS
status: done
parent: S-0137
owner: bytepunx
created: 2026-12-16T06:06:43Z
updated: 2026-12-18T18:16:34Z
transitions:
  - to: ready
    at: 2026-12-18T17:35:23Z
    by: agent-S-0137
  - to: in-progress
    at: 2026-12-18T17:35:23Z
    by: agent-S-0137
  - to: done
    at: 2026-12-18T17:43:06Z
    by: agent-S-0137
stream: S-0137
tags: [clients, elixir]
touches: [clients/elixir/lib/authstar_client/jwks_keys.ex, clients/elixir/lib/authstar_client/per_tenant_keys.ex, clients/elixir/test/authstar_client/jwks_keys_test.exs, clients/elixir/test/authstar_client/per_tenant_keys_test.exs, clients/elixir/mix.exs, clients/elixir/mix.lock, clients/elixir/lib/authstar_client/jwks_cache.ex, clients/elixir/lib/authstar_client/jwks_fetcher.ex, clients/elixir/test/support/fake_fetcher.ex, clients/elixir/test/support/https_server.ex, ".github/workflows/publish-elixir.yml"]
after: [T-0571]
usage:
  source: log
  seconds: 463
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 48
      output: 16844
      cache_read: 4415408
      cache_write: 99655
      cost: 1.9405
---
# T-0572 AuthstarClient's supervised key sources fetch a JWKS over HTTPS with cache, refetch, and cooldown, and resolve each tenant's JWKS

## Work

Write `AuthstarClient.JwksKeys` and `AuthstarClient.PerTenantKeys`, each with a `child_spec` the application adds to its supervision tree, as the contract in `clients/conformance/README.md` gives them: HTTPS only with certificate verification on, cached up to 10 minutes in a store concurrent callers read without serialising on one process, one more fetch on an unknown `kid` with a 30-second cooldown, a failed fetch as `key-resolution-failed`; the tenant value checked as a slug before it builds `https://authstar.<domain>/.well-known/jwks.json`, a resolver the caller gives, one source per tenant, and verifying with no fixed expected tenant. Add the HTTP client to `mix.exs`.

Test them against a local HTTPS server with a test certificate: caching, a rotation picked up on a new `kid`, the cooldown, a refused `http://` URL, two tenants, and a tenant value with a dot or slash refused before any fetch.

It waits for T-0571, whose key-source behaviour it implements and which writes `mix.exs` before it.

## Done when

- `mix test` passes in `clients/elixir`, warnings as errors.

## Notes
