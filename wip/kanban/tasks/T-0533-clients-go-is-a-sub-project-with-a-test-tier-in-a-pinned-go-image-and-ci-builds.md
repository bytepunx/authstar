---
id: T-0533
type: task
nature: feature
title: clients/go is a sub-project with a test tier in a pinned Go image, and CI builds it on its minimum and the latest Go
status: done
parent: S-0132
owner: bytepunx
created: 2026-12-16T06:00:13Z
updated: 2026-12-17T21:11:46Z
transitions:
  - to: ready
    at: 2026-12-17T21:08:49Z
    by: agent-S-0132
  - to: in-progress
    at: 2026-12-17T21:08:49Z
    by: agent-S-0132
  - to: done
    at: 2026-12-17T21:11:46Z
    by: agent-S-0132
stream: S-0132
tags: [clients, go, ci, testing]
touches: [system-flow.yaml, scripts/test.sh, ".github/workflows/ci.yml", docs/contributors/index.md, scripts/README.md]
after: [T-0531]
usage:
  source: log
  seconds: 177
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 30
      output: 11900
      cache_read: 2261711
      cache_write: 40242
      cost: 0.9575
---
# T-0533 clients/go is a sub-project with a test tier in a pinned Go image, and CI builds it on its minimum and the latest Go

## Work

Add `clients/go` as a sub-project of kind `go` with `flai subproject add`, and a test tier in `system-flow.yaml` that runs `scripts/test.sh clients/go` on `clients/go/**` and `clients/conformance/**`. In `scripts/test.sh`, add `clients/go` to the known projects and a branch that runs `go vet ./...` and `go test -race ./...` through `scripts/run-in-image.sh` in a Go image pinned by tag, as `clients/README.md` § adding a language says. Add a CI job to `.github/workflows/ci.yml`, started by changes under `clients/go` or `clients/conformance`, that runs the same on the module's minimum Go and the latest. Say in `docs/contributors/index.md` that `make test` covers it and needs Docker.

It waits for T-0531, so the tier has a module to run. It shares no path with T-0532 or T-0534, so the three run together.

## Done when

- `flai test clients/go/verify.go` runs the tier and passes.
- `flai check --strict` passes.

## Notes
