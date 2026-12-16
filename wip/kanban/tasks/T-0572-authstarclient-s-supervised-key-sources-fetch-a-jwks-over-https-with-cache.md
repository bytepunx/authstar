---
id: T-0572
type: task
nature: feature
title: AuthstarClient's supervised key sources fetch a JWKS over HTTPS with cache, refetch, and cooldown, and resolve each tenant's JWKS
status: backlog
parent: S-0137
owner: bytepunx
created: 2026-12-16T06:06:43Z
updated: 2026-12-16T06:06:43Z
transitions: []
stream: S-0137
tags: [clients, elixir]
touches: [clients/elixir/lib/authstar_client/jwks_keys.ex, clients/elixir/lib/authstar_client/per_tenant_keys.ex, clients/elixir/test/authstar_client/jwks_keys_test.exs, clients/elixir/test/authstar_client/per_tenant_keys_test.exs, clients/elixir/mix.exs, clients/elixir/mix.lock]
after: [T-0571]
---
# T-0572 AuthstarClient's supervised key sources fetch a JWKS over HTTPS with cache, refetch, and cooldown, and resolve each tenant's JWKS

## Work

Write `AuthstarClient.JwksKeys` and `AuthstarClient.PerTenantKeys`, each with a `child_spec` the application adds to its supervision tree, as the contract in `clients/conformance/README.md` gives them: HTTPS only with certificate verification on, cached up to 10 minutes in a store concurrent callers read without serialising on one process, one more fetch on an unknown `kid` with a 30-second cooldown, a failed fetch as `key-resolution-failed`; the tenant value checked as a slug before it builds `https://authstar.<domain>/.well-known/jwks.json`, a resolver the caller gives, one source per tenant, and verifying with no fixed expected tenant. Add the HTTP client to `mix.exs`.

Test them against a local HTTPS server with a test certificate: caching, a rotation picked up on a new `kid`, the cooldown, a refused `http://` URL, two tenants, and a tenant value with a dot or slash refused before any fetch.

It waits for T-0571, whose key-source behaviour it implements and which writes `mix.exs` before it.

## Done when

- `mix test` passes in `clients/elixir`, warnings as errors.

## Notes
