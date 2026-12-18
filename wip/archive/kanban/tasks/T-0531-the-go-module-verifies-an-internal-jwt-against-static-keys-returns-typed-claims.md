---
id: T-0531
type: task
nature: feature
title: The Go module verifies an internal JWT against static keys, returns typed claims, and passes every conformance vector
status: done
parent: S-0132
owner: bytepunx
created: 2026-12-16T06:00:01Z
updated: 2026-12-17T21:08:44Z
transitions:
  - to: ready
    at: 2026-12-17T21:05:48Z
    by: agent-S-0132
  - to: in-progress
    at: 2026-12-17T21:05:48Z
    by: agent-S-0132
  - to: done
    at: 2026-12-17T21:08:44Z
    by: agent-S-0132
stream: S-0132
tags: [clients, go]
touches: [clients/go/go.mod, clients/go/doc.go, clients/go/claims.go, clients/go/errors.go, clients/go/verify.go, clients/go/keys.go, clients/go/verify_test.go, clients/go/conformance_test.go]
usage:
  source: log
  seconds: 176
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 19
      output: 6070
      cache_read: 1637617
      cache_write: 30981
      cost: 0.6715
---
# T-0531 The Go module verifies an internal JWT against static keys, returns typed claims, and passes every conformance vector

## Work

Create the module at `clients/go`, path `github.com/bytepunx/authstar/clients/go`, package `authstar`, declaring the oldest Go release the Go team still supports as its minimum. Choose a maintained JWT/JOSE library, or the standard library's `crypto/ecdsa` alone, and say why in the package doc.

Write the typed claims, an `Error` carrying the contract's reason code, a `KeySource` interface, static keys from a JWKS document, and `VerifyInternalJWT(ctx, token, keys, expectedTenant)` with an option for the time to verify at. Follow `clients/conformance/README.md` rule by rule. Test the cases in `verify_test.go`, and in `conformance_test.go` read `../conformance/jwks.json` and `vectors.json` and check every vector.

This task waits for none: it is the module's first.

## Done when

- `go test ./...` and `go vet ./...` pass in `clients/go`, every vector included.
- A degraded token returns claims and no error.

## Notes
