---
id: T-0537
type: task
nature: feature
title: release-please tags the Go module clients/go/vX.Y.Z and a workflow asks the Go module proxy for each new tag
status: done
parent: S-0132
owner: bytepunx
created: 2026-12-16T06:00:34Z
updated: 2026-12-17T21:19:42Z
transitions:
  - to: ready
    at: 2026-12-17T21:17:02Z
    by: agent-S-0132
  - to: in-progress
    at: 2026-12-17T21:17:02Z
    by: agent-S-0132
  - to: done
    at: 2026-12-17T21:19:42Z
    by: agent-S-0132
stream: S-0132
tags: [clients, go, release, ci]
touches: [clients/release-please-config.json, clients/.release-please-manifest.json, ".github/workflows/publish-go.yml", docs/operators/index.md]
after: [T-0536]
usage:
  source: log
  seconds: 160
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 37
      output: 14420
      cache_read: 2740577
      cache_write: 48762
      cost: 1.1603
---
# T-0537 release-please tags the Go module clients/go/vX.Y.Z and a workflow asks the Go module proxy for each new tag

## Work

Add `go` to `clients/release-please-config.json` as a `go` component whose tags are `clients/go/vX.Y.Z`, the form the Go toolchain needs for a module in that subdirectory, and to the manifest at `0.1.0`. Check the tag form release-please makes against it before relying on it. Write `.github/workflows/publish-go.yml`: on such a tag, run the tests, then fetch the module at the tag through `proxy.golang.org`, so it is listed without waiting for a first user. In `docs/operators/index.md`, say the Go module needs no registry account.

It waits for T-0536, the last code change: the first tag releases the whole module.

## Done when

- The config produces `clients/go/v0.1.0` for a first release, shown by release-please's dry run or its documented tag rule.
- The operators guide says no setup is needed.

## Notes
