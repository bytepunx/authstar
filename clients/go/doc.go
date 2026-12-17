// Package authstar verifies the internal JWT that portcullis forwards to an upstream, as
// the contract in clients/conformance/README.md gives it, and returns its typed claims.
//
// A token is verified with VerifyInternalJWT against a KeySource: static keys from a JWKS
// document (StaticKeysFromJWKS), a fixed JWKS URL, or a per-tenant source that resolves
// each tenant's keys from its domain. A refusal is an *Error carrying one of the contract's
// reason codes; a degraded token is returned as claims, never as an error, and the caller
// decides what a degraded identity may do.
//
// The package uses only the standard library. The token has one algorithm, ES256, which
// crypto/ecdsa verifies directly, and making each check here maps every refusal onto the
// contract's reason codes one to one, where a general JOSE library would answer in its own
// terms and accept more than the contract allows.
//
// Framework middleware lives in subpackages of this module: authstarhttp for net/http and
// every router built on http.Handler, authstargin for Gin, and authstarecho for Echo.
package authstar
