---
id: T-0535
type: task
nature: feature
title: authstargin verifies the Bearer token in Gin middleware and sets the claims on the Gin context
status: done
parent: S-0132
owner: bytepunx
created: 2026-12-16T06:00:24Z
updated: 2026-12-17T21:15:17Z
transitions:
  - to: ready
    at: 2026-12-17T21:12:33Z
    by: agent-S-0132
  - to: in-progress
    at: 2026-12-17T21:12:33Z
    by: agent-S-0132
  - to: done
    at: 2026-12-17T21:15:17Z
    by: agent-S-0132
stream: S-0132
tags: [clients, go, gin]
touches: [clients/go/authstargin/middleware.go, clients/go/authstargin/middleware_test.go, clients/go/go.mod, clients/go/go.sum]
after: [T-0532, T-0534]
usage:
  source: log
  seconds: 164
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 20
      output: 8019
      cache_read: 1524099
      cache_write: 27118
      cost: 0.6452
---
# T-0535 authstargin verifies the Bearer token in Gin middleware and sets the claims on the Gin context

## Work

Write package `authstargin`: a `gin.HandlerFunc` that verifies the Bearer token, sets the claims on the Gin context with a typed getter, and aborts with the status `authstarhttp` maps each error to. Add Gin to `go.mod`. Test it with `httptest` for each case the story's third criterion lists.

It waits for T-0532, which changes `go.mod` before it, and for T-0534, whose error-to-status mapping it reuses.

## Done when

- `go test ./authstargin/...` passes.

## Notes
