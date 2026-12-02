---
id: T-0287
type: task
nature: feature
title: design/system/release.md says which tag publishes which image under which name and version, linked from the design index and overview
status: done
parent: S-0065
owner: bytepunx
created: 2026-11-29T13:45:07Z
updated: 2026-12-02T18:58:48Z
transitions:
  - to: ready
    at: 2026-12-02T18:56:58Z
    by: agent-S-0065
  - to: in-progress
    at: 2026-12-02T18:56:58Z
    by: agent-S-0065
  - to: done
    at: 2026-12-02T18:58:48Z
    by: agent-S-0065
stream: S-0065
tags: [ci]
touches: [design/system/release.md, design/system/README.md, design/system/overview.md]
after: [T-0285]
usage:
  source: log
  seconds: 110
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 15
      output: 2605
      cache_read: 1323313
      cache_write: 13583
      cost: 0.4255
---
# T-0287 design/system/release.md says which tag publishes which image under which name and version, linked from the design index and overview

## Work

Write `design/system/release.md` with front matter (`title`, `updated`, `status`): a table of each component tag, the image it publishes, its registry and name, its version, and its platforms, as `scripts/release-image.sh` decides them; that `ci.yml`'s `:latest`/`:sha` push on main stays for the harnesses; and a heading the chart's artifact will fill (S-0067). Link it from `design/system/README.md` and from `design/system/overview.md`'s cross-cutting section. It waits for T-0285, whose mapping it describes; it can run beside T-0286.

## Done when

- `design/system/release.md` exists and agrees with `scripts/release-image.sh`
- `design/system/README.md` and `design/system/overview.md` link it, and the markdown lint passes on all three

## Notes
