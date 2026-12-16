---
id: T-0537
type: task
nature: feature
title: release-please tags the Go module clients/go/vX.Y.Z and a workflow asks the Go module proxy for each new tag
status: backlog
parent: S-0132
owner: bytepunx
created: 2026-12-16T06:00:34Z
updated: 2026-12-16T06:00:34Z
transitions: []
stream: S-0132
tags: [clients, go, release, ci]
touches: [clients/release-please-config.json, clients/.release-please-manifest.json, ".github/workflows/publish-go.yml", docs/operators/index.md]
after: [T-0536]
---
# T-0537 release-please tags the Go module clients/go/vX.Y.Z and a workflow asks the Go module proxy for each new tag

## Work

Add `go` to `clients/release-please-config.json` as a `go` component whose tags are `clients/go/vX.Y.Z`, the form the Go toolchain needs for a module in that subdirectory, and to the manifest at `0.1.0`. Check the tag form release-please makes against it before relying on it. Write `.github/workflows/publish-go.yml`: on such a tag, run the tests, then fetch the module at the tag through `proxy.golang.org`, so it is listed without waiting for a first user. In `docs/operators/index.md`, say the Go module needs no registry account.

It waits for T-0536, the last code change: the first tag releases the whole module.

## Done when

- The config produces `clients/go/v0.1.0` for a first release, shown by release-please's dry run or its documented tag rule.
- The operators guide says no setup is needed.

## Notes
