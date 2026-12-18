---
id: S-0132
type: story
nature: feature
title: A Go module verifies the internal JWT, with net/http, Gin, and Echo middleware, and is released as a Go module tag
status: done
parent: E-0008
owner: bytepunx
created: 2026-12-16T05:59:53Z
updated: 2026-12-18T17:23:28Z
transitions:
  - to: ready
    at: 2026-12-16T08:15:05Z
    by: bytepunx
  - to: in-progress
    at: 2026-12-17T21:04:26Z
    by: agent-S-0132
  - to: review
    at: 2026-12-17T21:30:01Z
    by: agent-S-0132
  - to: in-progress
    at: 2026-12-18T00:28:28Z
    by: flai
  - to: review
    at: 2026-12-18T00:53:00Z
    by: agent-S-0132
  - to: done
    at: 2026-12-18T17:23:28Z
    by: bytepunx
tags: [clients, go]
topics: [jwt, documentation, release, go]
touches: [clients/go, clients/go/go.mod, clients/go/go.sum, clients/go/doc.go, clients/go/claims.go, clients/go/errors.go, clients/go/verify.go, clients/go/keys.go, clients/go/verify_test.go, clients/go/conformance_test.go, clients/go/jwks.go, clients/go/tenant.go, clients/go/jwks_test.go, clients/go/tenant_test.go, clients/go/authstarhttp/middleware.go, clients/go/authstarhttp/middleware_test.go, clients/go/authstargin/middleware.go, clients/go/authstargin/middleware_test.go, clients/go/authstarecho/middleware.go, clients/go/authstarecho/middleware_test.go, system-flow.yaml, scripts/test.sh, scripts/README.md, ".github/workflows/ci.yml", docs/contributors/index.md, clients/release-please-config.json, clients/.release-please-manifest.json, ".github/workflows/publish-go.yml", docs/operators/index.md, clients/README.md, docs/developers/index.md, design/tech/tech-stack.md, design/system/overview.md, clients/go/example_test.go, design/issues/I-0099-a-story-s-worktree-starts-with-no-node-modules-so-its-close-out-stops-at-the.md, design/issues/summary.md, design/issues/I-0113-acceptance-s-rebase-job-does-not-settle-two-stories-sibling-entries-added-at.md, design/issues/I-0114-tower-s-health-spec-fails-under-host-load-get-ready-with-a-check-that-never.md, design/issues/I-0115-steward-s-stuck-erasure-requests-e2e-spec-fails-at-its-connect-step-under-host.md]
after: [S-0127]
agent:
  harness: claude-code
  model: claude-opus-5-5
  config:
    effort: high
usage:
  source: log
  seconds: 3023
  priced_by: harness
  turns:
    - day: 2026-12-17
      ceremony: 2
      work: 47
    - day: 2026-12-18
      ceremony: 3
      work: 45
  subagents:
    - type: fork
      runs: 8
      calls: 64
      cost: 4.8132
      last: 2026-12-17T21:17:28Z
  models:
    - model: claude-opus-5-5
      input: 380
      output: 120669
      cache_read: 32553084
      cache_write: 615852
      cost: 13.3483
  strategic:
    - kind: orchestrator
      seconds: 56
      estimated: true
      models:
        - model: claude-opus-5-5
          input: 24
          output: 178
          cache_read: 800424
          cache_write: 246126
          cost: 1.1327
cost_of_delay:
  value: 52.29
  by: planner-E-0008
  at: 2026-12-16T06:10:09Z
forecast:
  duration: 1h45m
  delivery: 2026-12-18T01:34:00Z
  basis: "Its own forecast of 1h45m; 1st in the pull order with an in-progress limit of 2, behind S-0112 and S-0131."
  by: flai
  at: 2026-12-17T21:02:11Z
finalized:
  by: orchestrator
  at: 2026-12-16T06:12:03Z
---
# S-0132 A Go module verifies the internal JWT, with net/http, Gin, and Echo middleware, and is released as a Go module tag

## Goal

A Go application behind portcullis verifies the internal JWT with a module from this repository instead of hand-rolling it. `clients/` has no Go directory yet. The module lives at `clients/go`, as `clients/README.md` lays out one top-level directory per language, with path `github.com/bytepunx/authstar/clients/go`: one module, with each framework a subpackage, as that README says for Go.

It keeps the contract in `clients/conformance/README.md` and passes every vector there. net/http middleware covers the standard library and every router built on `http.Handler`, such as chi and gorilla/mux; Gin and Echo, the two most used Go frameworks with their own handler types, get their own.

## Acceptance criteria

- [x] The module verifies an internal JWT as the contract says, returns typed claims with `enrichmentStatus` as a value, `roles` and `permissions` apart, and an `Email()` helper, refuses with the contract's reason codes, and passes every vector in `clients/conformance` at the vector's time
- [x] It offers the contract's three key sources: a fixed JWKS URL, the per-tenant source with a resolver the caller gives, and static keys
- [x] `authstarhttp` gives net/http a middleware that puts the claims on the request's context, `authstargin` gives Gin one, and `authstarecho` gives Echo one; each answers as the contract says, and each is tested for a valid, a degraded, an expired, a wrong-tenant, and a missing token, and a WebSocket upgrade request
- [x] `clients/go` is a sub-project in `system-flow.yaml` with a test tier that runs `go test` and `go vet` through `scripts/run-in-image.sh` in a pinned Go image, and CI builds it on the module's declared minimum Go version and the latest
- [x] Releases are tags `clients/go/vX.Y.Z` that release-please makes, as the Go toolchain needs for a module in a subdirectory, and a workflow asks the Go module proxy for each new tag so it is listed at once; no registry account is needed, which `docs/operators/index.md` says
- [x] `clients/README.md` and `docs/developers/index.md` show a Go upstream verifying the token with each middleware, `design/tech/tech-stack.md` records each dependency, and `design/system/overview.md`'s `clients` row names Go

## Tasks
- T-0531 The Go module verifies an internal JWT against static keys, returns typed claims, and passes every conformance vector
- T-0532 The Go module fetches a JWKS over HTTPS with cache, refetch, and cooldown, and resolves each tenant's JWKS from its domain
- T-0533 clients/go is a sub-project with a test tier in a pinned Go image, and CI builds it on its minimum and the latest Go
- T-0534 authstarhttp verifies the Bearer token in net/http middleware and puts the claims on the request's context
- T-0535 authstargin verifies the Bearer token in Gin middleware and sets the claims on the Gin context
- T-0536 authstarecho verifies the Bearer token in Echo middleware and sets the claims on the Echo context
- T-0537 release-please tags the Go module clients/go/vX.Y.Z and a workflow asks the Go module proxy for each new tag
- T-0538 clients/README.md and the developers guide show a Go upstream with each middleware, and tech-stack.md records the module's dependencies

## Notes

Drafted by the planner for E-0008.

### Planning

Tasks and layers:

| Layer | Tasks | Why |
|-------|-------|-----|
| 1 | T-0531 | The module, its claims, and verification against static keys |
| 2 | T-0532, T-0533, T-0534 | Key sources, the tier, and net/http middleware all build on T-0531; no path in common |
| 3 | T-0535 | Gin; after T-0532 for `go.mod` and T-0534 for the error-to-status mapping |
| 4 | T-0536 | Echo; after T-0535 for `go.mod` |
| 5 | T-0537, T-0538 | Release and docs, once the module is whole; no path in common |

Touches, and where each came from (none was declared before this plan):

| Touch | Source |
|-------|--------|
| `clients/go` (folder) | layout: a new directory. Kept as a folder touch because the agent may add files there, such as test fixtures or an example, that no task can name yet; no other open story touches below it |
| `clients/go/*.go`, `go.mod`, `go.sum` | design: `clients/README.md` § Core (one module, subpackages); criteria 1 and 2 |
| `clients/go/authstarhttp`, `authstargin`, `authstarecho` files | criterion 3 |
| `system-flow.yaml`, `scripts/test.sh`, `.github/workflows/ci.yml`, `docs/contributors/index.md` | layout: how S-0054 added the Rust crate's tier; criterion 4 |
| `scripts/README.md` | co-change (20%): it describes what `scripts/test.sh` runs |
| `clients/release-please-config.json`, `clients/.release-please-manifest.json`, `.github/workflows/publish-go.yml`, `docs/operators/index.md` | criterion 5 |
| `clients/README.md`, `docs/developers/index.md`, `design/tech/tech-stack.md`, `design/system/overview.md` | criterion 6 |

`flai touches suggest` also listed `integration/README.md`, `chart/README.md`, `portcullis/TESTING.md`, and the TypeScript packages' files. This story changes none of them.

`after`: S-0127. This story reads S-0127's contract (`clients/conformance/README.md`), its vectors (`clients/conformance/vectors.json` and `jwks.json`), and `scripts/run-in-image.sh`, which its tier runs.

Figures:

- Forecast: `flai forecast` gave 1h13m, the median 114 s per unit of size over 12 done large feature stories, times size 38. Raised to 1h45m. Those stories worked in toolchains the repository already held; this one starts a language from nothing, its tier runs in Docker with cold image pulls and module downloads, and S-0054, the nearest precedent, was itself raised for a cold build. The delivery is flai's play-out with the 32 minutes added.
- Cost of delay: 52.29 USD a week, `flai cod`'s share of E-0008's 500 USD a week penalty by this story's forecast. Kept, for the reason S-0127 gives.
- 2026-12-18T00:28:28Z: moved to in-progress: rebase and resolve job S-0132-20261218T002828Z: the rebase of story/S-0132 onto main stopped on conflicts in clients/.release-please-manifest.json, clients/release-please-config.json, docs/operators/index.md, which flai aborted, so the branch is as it was; its agent settles it in the worktree and syncs it with flai stream sync S-0132
