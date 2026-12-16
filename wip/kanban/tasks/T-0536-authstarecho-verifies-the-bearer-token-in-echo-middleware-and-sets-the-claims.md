---
id: T-0536
type: task
nature: feature
title: authstarecho verifies the Bearer token in Echo middleware and sets the claims on the Echo context
status: backlog
parent: S-0132
owner: bytepunx
created: 2026-12-16T06:00:29Z
updated: 2026-12-16T06:00:29Z
transitions: []
stream: S-0132
tags: [clients, go, echo]
touches: [clients/go/authstarecho/middleware.go, clients/go/authstarecho/middleware_test.go, clients/go/go.mod, clients/go/go.sum]
after: [T-0535]
---
# T-0536 authstarecho verifies the Bearer token in Echo middleware and sets the claims on the Echo context

## Work

Write package `authstarecho`: an `echo.MiddlewareFunc` that verifies the Bearer token, sets the claims on the Echo context with a typed getter, and answers with the status `authstarhttp` maps each error to. Add Echo to `go.mod`. Test it with `httptest` for each case the story's third criterion lists.

It waits for T-0535, which changes `go.mod` before it.

## Done when

- `go test ./authstarecho/...` passes.

## Notes
