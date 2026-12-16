---
id: T-0534
type: task
nature: feature
title: authstarhttp verifies the Bearer token in net/http middleware and puts the claims on the request's context
status: backlog
parent: S-0132
owner: bytepunx
created: 2026-12-16T06:00:20Z
updated: 2026-12-16T06:00:20Z
transitions: []
stream: S-0132
tags: [clients, go]
touches: [clients/go/authstarhttp/middleware.go, clients/go/authstarhttp/middleware_test.go]
after: [T-0531]
---
# T-0534 authstarhttp verifies the Bearer token in net/http middleware and puts the claims on the request's context

## Work

Write package `authstarhttp`: `Middleware(keys, expectedTenant, ...opts) func(http.Handler) http.Handler`, with a per-tenant mode, and `ClaimsFrom(ctx)`. It reads the `Authorization: Bearer` token, verifies it, and puts the claims on the request's context. It answers 401 with `WWW-Authenticate: Bearer` for a missing or refused token and 503 on `key-resolution-failed`, and passes a degraded token on. Expose the mapping from an error to a status, so the Gin and Echo middleware answer the same. Test it with `httptest` and static keys for each case the story's third criterion lists, and with a chi router to show it fits one.

It waits for T-0531, whose verification it wraps. It needs only the standard library, so it leaves `go.mod` alone and runs beside T-0532 and T-0533; a chi test dependency, if used, moves it after T-0532.

## Done when

- `go test ./authstarhttp/...` passes.

## Notes
