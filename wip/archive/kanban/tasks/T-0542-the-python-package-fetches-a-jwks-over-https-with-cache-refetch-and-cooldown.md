---
id: T-0542
type: task
nature: feature
title: The Python package fetches a JWKS over HTTPS with cache, refetch, and cooldown, and resolves each tenant's JWKS, from sync and async code
status: done
parent: S-0133
owner: bytepunx
created: 2026-12-16T06:01:13Z
updated: 2026-12-22T09:04:06Z
transitions:
  - to: ready
    at: 2026-12-22T08:59:03Z
    by: agent-S-0133
  - to: in-progress
    at: 2026-12-22T08:59:03Z
    by: agent-S-0133
  - to: done
    at: 2026-12-22T09:04:06Z
    by: agent-S-0133
stream: S-0133
tags: [clients, python]
touches: [clients/python/src/authstar_client/jwks.py, clients/python/src/authstar_client/tenant.py, clients/python/tests/test_jwks.py, clients/python/tests/test_tenant.py, clients/python/pyproject.toml, clients/python/src/authstar_client/__init__.py, clients/python/uv.lock]
after: [T-0540]
usage:
  source: log
  seconds: 303
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 38
      output: 14124
      cache_read: 4609798
      cache_write: 46137
      cost: 1.5188
---
# T-0542 The Python package fetches a JWKS over HTTPS with cache, refetch, and cooldown, and resolves each tenant's JWKS, from sync and async code

## Work

Write the JWKS key source in `jwks.py` and the per-tenant source in `tenant.py`, as the contract in `clients/conformance/README.md` gives them: HTTPS only, cached up to 10 minutes, one more fetch on an unknown `kid` with a 30-second cooldown, a failed fetch as `key-resolution-failed`; the tenant value checked as a slug before it builds `https://authstar.<domain>/.well-known/jwks.json`, a resolver the caller gives, one source per tenant, and verifying with no fixed expected tenant. Each has a synchronous and an asynchronous way to get a key, so Flask and Django call one and Starlette the other without blocking its event loop; both are thread-safe.

Test them against a local HTTPS server with a test certificate: caching, a rotation picked up on a new `kid`, the cooldown, a refused `http://` URL, two tenants, and a tenant value with a dot or slash refused before any fetch.

It waits for T-0540, whose key-source protocol and `pyproject.toml` it builds on.

## Done when

- The tests, the type check, and the lint pass.

## Notes
