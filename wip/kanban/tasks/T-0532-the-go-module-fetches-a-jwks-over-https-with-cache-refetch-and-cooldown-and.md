---
id: T-0532
type: task
nature: feature
title: The Go module fetches a JWKS over HTTPS with cache, refetch, and cooldown, and resolves each tenant's JWKS from its domain
status: done
parent: S-0132
owner: bytepunx
created: 2026-12-16T06:00:09Z
updated: 2026-12-17T21:11:40Z
transitions:
  - to: ready
    at: 2026-12-17T21:08:49Z
    by: agent-S-0132
  - to: in-progress
    at: 2026-12-17T21:08:49Z
    by: agent-S-0132
  - to: done
    at: 2026-12-17T21:11:40Z
    by: agent-S-0132
stream: S-0132
tags: [clients, go]
touches: [clients/go/jwks.go, clients/go/tenant.go, clients/go/jwks_test.go, clients/go/tenant_test.go, clients/go/go.mod]
after: [T-0531]
usage:
  source: log
  seconds: 171
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 17
      output: 6578
      cache_read: 1250152
      cache_write: 22244
      cost: 0.5293
---
# T-0532 The Go module fetches a JWKS over HTTPS with cache, refetch, and cooldown, and resolves each tenant's JWKS from its domain

## Work

Write the JWKS key source in `jwks.go` and the per-tenant source in `tenant.go`, each a `KeySource`, as the contract in `clients/conformance/README.md` gives them: HTTPS only, keys cached up to 10 minutes, one more fetch on an unknown `kid` with a 30-second cooldown, a failed fetch as `key-resolution-failed`; and for the per-tenant source, the tenant value checked as a slug before it builds `https://authstar.<domain>/.well-known/jwks.json`, a resolver the caller gives, one source per tenant, and verifying with no fixed expected tenant. Both are safe for concurrent use.

Test them against `httptest.NewTLSServer`: caching, a rotation picked up on a new `kid`, the cooldown, a refused `http://` URL, two tenants, and a tenant value with a dot or slash refused before any fetch.

It waits for T-0531, whose `KeySource` and `go.mod` it builds on.

## Done when

- `go test -race ./...` passes in `clients/go`.

## Notes
