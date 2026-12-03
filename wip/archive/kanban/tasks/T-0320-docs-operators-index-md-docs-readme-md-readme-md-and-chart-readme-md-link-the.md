---
id: T-0320
type: task
nature: feature
title: docs/operators/index.md, docs/README.md, README.md, and chart/README.md link the install guide
status: done
parent: S-0073
owner: bytepunx
created: 2026-11-29T13:49:13Z
updated: 2026-12-03T22:31:16Z
transitions:
  - to: ready
    at: 2026-12-03T22:25:18Z
    by: agent-S-0073
  - to: in-progress
    at: 2026-12-03T22:25:18Z
    by: agent-S-0073
  - to: done
    at: 2026-12-03T22:31:16Z
    by: agent-S-0073
stream: S-0073
tags: [docs]
touches: [docs/operators/index.md, docs/README.md, README.md, chart/README.md]
after: [T-0317]
usage:
  source: log
  seconds: 358
  estimated: true
  priced_by: harness
  models:
    - model: claude-opus-5-5
      input: 16
      output: 4755
      cache_read: 1587058
      cache_write: 17371
      cost: 0.5302
---
# T-0320 docs/operators/index.md, docs/README.md, README.md, and chart/README.md link the install guide

## Work

Link `docs/operators/install.md` from `docs/operators/index.md` (with its settings indexed there, as `documentation.md` asks), `docs/README.md`, the repository's `README.md`, and `chart/README.md`, and remove any line left in `chart/README.md` calling publishing a follow-up. It waits for the guide's file to exist and runs beside the install section.

## Done when

- The four files link the guide by relative path, and the markdown lint passes on each

## Notes
